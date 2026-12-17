import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { JsonBackupModal } from '../components/JsonBackupModal';
import { useSubscriptions } from '../context/SubscriptionsContext';
import { sendTestNotification } from '../services/notifications';
import { CATEGORY_META, COLORS } from '../theme/colors';
import { CATEGORIES, type SubscriptionCategory } from '../types/subscription';
import { formatEuro, getMonthlyEquivalent } from '../utils/currency';
import { describeReminderSchedulePT } from '../utils/dates';

const REMINDER_DAYS_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: 'No dia' },
  { value: 1, label: '1 dia' },
  { value: 2, label: '2 dias' },
  { value: 3, label: '3 dias' },
  { value: 5, label: '5 dias' },
  { value: 7, label: '7 dias' },
];

const REMINDER_REPEAT_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: '1 vez' },
  { value: 2, label: '2 vezes' },
  { value: 3, label: '3 vezes' },
];

const REMINDER_HOURS = [8, 9, 10, 12, 18, 20];

export const SettingsScreen: React.FC = () => {
  const {
    subscriptions,
    settings,
    scheduledCount,
    updateSettings,
    rescheduleNotifications,
    exportBackupString,
    importBackupString,
    loadSampleData,
    clearAllData,
  } = useSubscriptions();

  const [jsonModalVisible, setJsonModalVisible] = useState(false);
  const [jsonModalMode, setJsonModalMode] = useState<'export' | 'import'>(
    'export',
  );
  const [exportedText, setExportedText] = useState('');

  const reminderSummary = useMemo(
    () =>
      describeReminderSchedulePT(
        settings.reminderDaysBefore,
        settings.reminderRepeatCount,
        settings.reminderHour,
      ),
    [
      settings.reminderDaysBefore,
      settings.reminderRepeatCount,
      settings.reminderHour,
    ],
  );

  const categoryBreakdown = useMemo(() => {
    const map = new Map<SubscriptionCategory, number>();
    for (const cat of CATEGORIES) {
      map.set(cat, 0);
    }
    for (const sub of subscriptions) {
      const current = map.get(sub.category) ?? 0;
      map.set(sub.category, current + getMonthlyEquivalent(sub));
    }
    return CATEGORIES.map((cat) => ({
      category: cat,
      monthlyAmount: map.get(cat) ?? 0,
    })).filter((entry) => entry.monthlyAmount > 0);
  }, [subscriptions]);

  const handleToggleNotifications = async (enabled: boolean) => {
    const ok = await updateSettings({ notificationsEnabled: enabled });
    if (enabled && !ok) {
      Alert.alert(
        'Permissão necessária',
        'Ativa as notificações para a aplicação Mensalidades nas Definições do iPhone para receberes os teus lembretes.',
      );
    }
  };

  const handleTestNotification = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Indisponível na Web',
        'As notificações locais funcionam apenas no dispositivo móvel (iPhone/Android).',
      );
      return;
    }

    const ok = await sendTestNotification(settings);
    if (ok) {
      Alert.alert(
        'Notificação agendada',
        'Vais receber uma notificação de teste dentro de 3 segundos.',
      );
    } else {
      Alert.alert(
        'Sem permissão',
        'Concede permissão de notificações nas Definições do iOS.',
      );
    }
  };

  const handleReschedule = async () => {
    const count = await rescheduleNotifications();
    Alert.alert(
      'Lembretes atualizados',
      count > 0
        ? `Foram agendados ${count} ${count === 1 ? 'lembrete' : 'lembretes'} com a tua configuração atual.`
        : 'Não existem lembretes ativos para agendar neste momento.',
    );
  };

  const handleExportFile = async () => {
    const json = exportBackupString();

    if (Platform.OS === 'web') {
      setExportedText(json);
      setJsonModalMode('export');
      setJsonModalVisible(true);
      return;
    }

    try {
      const dateStamp = new Date().toISOString().slice(0, 10);
      const fileName = `mensalidades-backup-${dateStamp}.json`;
      const file = new File(Paths.cache, fileName);
      file.create({ overwrite: true });
      await file.write(json);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Exportar cópia de segurança (JSON)',
          UTI: 'public.json',
        });
      } else {
        setExportedText(json);
        setJsonModalMode('export');
        setJsonModalVisible(true);
      }
    } catch (error) {
      console.warn('[settings] Erro ao exportar ficheiro:', error);
      setExportedText(json);
      setJsonModalMode('export');
      setJsonModalVisible(true);
    }
  };

  const handleOpenCopyJson = () => {
    setExportedText(exportBackupString());
    setJsonModalMode('export');
    setJsonModalVisible(true);
  };

  const handleImportFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      let content = '';
      if (Platform.OS === 'web' && asset.file) {
        content = await asset.file.text();
      } else {
        const pickedFile = new File(asset.uri);
        content = await pickedFile.text();
      }

      const count = await importBackupString(content);
      Alert.alert(
        'Backup importado',
        `Foram restauradas ${count} ${count === 1 ? 'mensalidade' : 'mensalidades'} com sucesso.`,
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Não foi possível ler o ficheiro JSON selecionado.';
      Alert.alert('Erro ao importar', message);
    }
  };

  const handleOpenPasteJson = () => {
    setJsonModalMode('import');
    setJsonModalVisible(true);
  };

  const handleLoadSamples = () => {
    const run = () => {
      void loadSampleData();
    };
    if (subscriptions.length === 0) {
      run();
      return;
    }
    Alert.alert(
      'Carregar dados de exemplo',
      'Isto irá substituir as mensalidades atuais por 5 exemplos PT-PT. Queres continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Substituir', style: 'destructive', onPress: run },
      ],
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'Apagar todos os dados',
      'Esta ação elimina todas as tuas mensalidades guardadas e cancela todos os lembretes. Recomenda-se exportar um backup JSON primeiro.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar tudo',
          style: 'destructive',
          onPress: () => {
            void clearAllData();
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Definições</Text>
        <Text style={styles.headerSubtitle}>
          Notificações locais e cópias de segurança
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Secção: Notificações */}
        <Text style={styles.sectionLabel}>NOTIFICAÇÕES LOCAIS</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View
                style={[styles.iconWrap, { backgroundColor: COLORS.primarySoft }]}
              >
                <Ionicons
                  name="notifications-outline"
                  size={19}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.settingTextCol}>
                <Text style={styles.settingTitle}>Avisos de pagamento</Text>
                <Text style={styles.settingSubtitle}>
                  {settings.notificationsEnabled
                    ? `${scheduledCount} ${scheduledCount === 1 ? 'lembrete agendado' : 'lembretes agendados'}`
                    : 'Notificações desativadas'}
                </Text>
              </View>
            </View>
            <Switch
              value={settings.notificationsEnabled}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {settings.notificationsEnabled && (
            <>
              <View style={styles.divider} />

              {/* Antecedência */}
              <View style={styles.optionBlock}>
                <Text style={styles.optionLabel}>Antecedência do aviso</Text>
                <View style={styles.chipsRow}>
                  {REMINDER_DAYS_OPTIONS.map((opt) => {
                    const selected = settings.reminderDaysBefore === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => {
                          void updateSettings({
                            reminderDaysBefore: opt.value,
                          });
                        }}
                        style={[
                          styles.optionChip,
                          selected && styles.optionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            selected && styles.optionChipTextSelected,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.divider} />

              {/* Quantas vezes */}
              <View style={styles.optionBlock}>
                <Text style={styles.optionLabel}>
                  Quantas vezes avisar por pagamento
                </Text>
                <View style={styles.chipsRow}>
                  {REMINDER_REPEAT_OPTIONS.map((opt) => {
                    const selected = settings.reminderRepeatCount === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => {
                          void updateSettings({
                            reminderRepeatCount: opt.value,
                          });
                        }}
                        style={[
                          styles.optionChip,
                          styles.repeatChip,
                          selected && styles.optionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            selected && styles.optionChipTextSelected,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.divider} />

              {/* Hora */}
              <View style={styles.optionBlock}>
                <Text style={styles.optionLabel}>Hora preferida</Text>
                <View style={styles.chipsRow}>
                  {REMINDER_HOURS.map((hour) => {
                    const selected = settings.reminderHour === hour;
                    return (
                      <Pressable
                        key={hour}
                        onPress={() => {
                          void updateSettings({ reminderHour: hour });
                        }}
                        style={[
                          styles.optionChip,
                          selected && styles.optionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            selected && styles.optionChipTextSelected,
                          ]}
                        >
                          {String(hour).padStart(2, '0')}:00
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Resumo legível */}
              <View style={styles.summaryPill}>
                <Ionicons
                  name="information-circle-outline"
                  size={15}
                  color={COLORS.info}
                />
                <Text style={styles.summaryPillText}>{reminderSummary}</Text>
              </View>

              <View style={styles.divider} />
              <View style={styles.inlineBtns}>
                <Pressable
                  onPress={handleTestNotification}
                  style={({ pressed }) => [
                    styles.smallActionBtn,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Ionicons
                    name="paper-plane-outline"
                    size={15}
                    color={COLORS.primary}
                  />
                  <Text style={styles.smallActionText}>Testar aviso</Text>
                </Pressable>

                <Pressable
                  onPress={handleReschedule}
                  style={({ pressed }) => [
                    styles.smallActionBtn,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={15}
                    color={COLORS.textSecondary}
                  />
                  <Text style={styles.smallActionText}>Reagendar</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>

        {/* Secção: Backup JSON */}
        <Text style={styles.sectionLabel}>CÓPIA DE SEGURANÇA (JSON)</Text>
        <View style={styles.card}>
          <Pressable
            onPress={handleExportFile}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && styles.rowPressed,
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: COLORS.successSoft }]}
            >
              <Ionicons
                name="share-outline"
                size={19}
                color={COLORS.success}
              />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Exportar ficheiro JSON</Text>
              <Text style={styles.settingSubtitle}>
                Guardar em Ficheiros, iCloud Drive ou partilhar
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            onPress={handleOpenCopyJson}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && styles.rowPressed,
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: COLORS.infoSoft }]}
            >
              <Ionicons name="copy-outline" size={18} color={COLORS.info} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Ver / Copiar JSON</Text>
              <Text style={styles.settingSubtitle}>
                Copiar o texto do backup diretamente
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            onPress={handleImportFile}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && styles.rowPressed,
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: COLORS.warningSoft }]}
            >
              <Ionicons
                name="document-text-outline"
                size={19}
                color={COLORS.warning}
              />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Importar ficheiro JSON</Text>
              <Text style={styles.settingSubtitle}>
                Restaurar a partir da app Ficheiros do iPhone
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            onPress={handleOpenPasteJson}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && styles.rowPressed,
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: COLORS.primarySoft }]}
            >
              <Ionicons
                name="clipboard-outline"
                size={18}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Importar colando JSON</Text>
              <Text style={styles.settingSubtitle}>
                Colar manualmente o conteúdo de um backup
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </Pressable>
        </View>

        {/* Secção: Distribuição por Categoria */}
        {categoryBreakdown.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>GASTO MENSAL POR CATEGORIA</Text>
            <View style={styles.card}>
              {categoryBreakdown.map((item, idx) => {
                const meta = CATEGORY_META[item.category];
                return (
                  <React.Fragment key={item.category}>
                    {idx > 0 && <View style={styles.divider} />}
                    <View style={styles.catRow}>
                      <View style={styles.catLeft}>
                        <View
                          style={[styles.catIcon, { backgroundColor: meta.bg }]}
                        >
                          <Ionicons
                            name={meta.icon}
                            size={16}
                            color={meta.color}
                          />
                        </View>
                        <Text style={styles.catName}>{item.category}</Text>
                      </View>
                      <Text style={styles.catValue}>
                        {formatEuro(item.monthlyAmount)}/mês
                      </Text>
                    </View>
                  </React.Fragment>
                );
              })}
            </View>
          </>
        )}

        {/* Secção: Gestão de dados */}
        <Text style={styles.sectionLabel}>GESTÃO DE DADOS</Text>
        <View style={styles.card}>
          <Pressable
            onPress={handleLoadSamples}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && styles.rowPressed,
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: COLORS.primarySoft }]}
            >
              <Ionicons
                name="sparkles-outline"
                size={18}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Carregar dados de exemplo</Text>
              <Text style={styles.settingSubtitle}>
                Preenche com 5 mensalidades típicas em Portugal
              </Text>
            </View>
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            onPress={handleClearAll}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && styles.rowPressed,
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: COLORS.dangerSoft }]}
            >
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingTitle, { color: COLORS.danger }]}>
                Apagar todos os dados
              </Text>
              <Text style={styles.settingSubtitle}>
                Remove todas as mensalidades do dispositivo
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.footerInfo}>
          <Ionicons
            name="lock-closed-outline"
            size={14}
            color={COLORS.textMuted}
          />
          <Text style={styles.footerText}>
            Mensalidades v1.1.0 · Dados guardados 100% localmente no dispositivo
          </Text>
        </View>
      </ScrollView>

      <JsonBackupModal
        visible={jsonModalVisible}
        mode={jsonModalMode}
        initialJson={exportedText}
        onClose={() => setJsonModalVisible(false)}
        onImportConfirm={async (raw) => {
          const count = await importBackupString(raw);
          Alert.alert(
            'Backup restaurado',
            `Foram importadas ${count} ${count === 1 ? 'mensalidade' : 'mensalidades'}.`,
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    gap: 12,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 12,
  },
  rowPressed: {
    backgroundColor: COLORS.surfacePressed,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextCol: {
    flex: 1,
    gap: 2,
  },
  settingTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  settingSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
    marginHorizontal: 15,
  },
  optionBlock: {
    padding: 15,
    gap: 10,
  },
  optionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  repeatChip: {
    flex: 1,
    alignItems: 'center',
  },
  optionChipSelected: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  optionChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  optionChipTextSelected: {
    color: COLORS.textPrimary,
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginHorizontal: 15,
    marginBottom: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: COLORS.infoSoft,
  },
  summaryPillText: {
    flex: 1,
    color: '#BAE6FD',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  inlineBtns: {
    flexDirection: 'row',
    padding: 12,
    gap: 10,
  },
  smallActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  smallActionText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  catValue: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
  },
  footerText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
