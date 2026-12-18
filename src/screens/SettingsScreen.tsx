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
import { describeReminderSchedule } from '../utils/dates';

const REMINDER_DAYS_VALUES = [0, 1, 2, 3, 5, 7];
const REMINDER_REPEAT_VALUES = [1, 2, 3];
const REMINDER_HOURS = [8, 9, 10, 12, 18, 20];

export const SettingsScreen: React.FC = () => {
  const {
    subscriptions,
    settings,
    colors,
    t,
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
      describeReminderSchedule(
        settings.reminderDaysBefore,
        settings.reminderRepeatCount,
        settings.reminderHour,
        settings.language,
      ),
    [
      settings.reminderDaysBefore,
      settings.reminderRepeatCount,
      settings.reminderHour,
      settings.language,
    ],
  );

  const handleToggleNotifications = async (enabled: boolean) => {
    const ok = await updateSettings({ notificationsEnabled: enabled });
    if (enabled && !ok) {
      Alert.alert(t.notifPermTitle, t.notifPermBody);
    }
  };

  const handleTestNotification = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(t.notifWebTitle, t.notifWebBody);
      return;
    }

    const ok = await sendTestNotification(settings);
    if (ok) {
      Alert.alert(t.notifTestScheduledTitle, t.notifTestScheduledBody);
    } else {
      Alert.alert(t.notifNoPermTitle, t.notifNoPermBody);
    }
  };

  const handleReschedule = async () => {
    const count = await rescheduleNotifications();
    Alert.alert(
      t.notifRescheduledTitle,
      count > 0 ? t.notifRescheduledBody(count) : t.notifRescheduledEmpty,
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
          dialogTitle: t.exportJsonFile,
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
      Alert.alert(t.backupImportedTitle, t.backupImportedBody(count));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : t.backupImportErrorFallback;
      Alert.alert(t.backupImportErrorTitle, message);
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
    Alert.alert(t.loadSampleConfirmTitle, t.loadSampleConfirmBody, [
      { text: t.cancel, style: 'cancel' },
      { text: t.replaceBtn, style: 'destructive', onPress: run },
    ]);
  };

  const handleClearAll = () => {
    Alert.alert(t.clearAllConfirmTitle, t.clearAllConfirmBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.clearAllConfirmBtn,
        style: 'destructive',
        onPress: () => {
          void clearAllData();
        },
      },
    ]);
  };

  const formatDayOption = (val: number): string => {
    if (val === 0) return t.dayOptionSameDay;
    if (val === 1) return t.dayOptionOne;
    return t.dayOptionMany(val);
  };

  const formatRepeatOption = (val: number): string =>
    val === 1 ? t.repeatOptionOne : t.repeatOptionMany(val);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          {t.settingsTitle}
        </Text>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
          {t.settingsSubtitle}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Secção: Aparência e Idioma */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t.sectionAppearanceLanguage}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {/* Tema: Modo noite / Modo dia */}
          <View style={styles.optionBlock}>
            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
              {t.themeLabel}
            </Text>
            <View style={styles.segmentedRow}>
              <Pressable
                onPress={() => {
                  void updateSettings({ themeMode: 'dark' });
                }}
                style={[
                  styles.modeBtn,
                  {
                    backgroundColor:
                      settings.themeMode === 'dark'
                        ? colors.primarySoft
                        : colors.surfaceElevated,
                    borderColor:
                      settings.themeMode === 'dark'
                        ? colors.primary
                        : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="moon-outline"
                  size={16}
                  color={
                    settings.themeMode === 'dark'
                      ? colors.primary
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.modeBtnText,
                    {
                      color:
                        settings.themeMode === 'dark'
                          ? colors.textPrimary
                          : colors.textSecondary,
                    },
                  ]}
                >
                  {t.themeDark}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  void updateSettings({ themeMode: 'light' });
                }}
                style={[
                  styles.modeBtn,
                  {
                    backgroundColor:
                      settings.themeMode === 'light'
                        ? colors.primarySoft
                        : colors.surfaceElevated,
                    borderColor:
                      settings.themeMode === 'light'
                        ? colors.primary
                        : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="sunny-outline"
                  size={16}
                  color={
                    settings.themeMode === 'light'
                      ? colors.warning
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.modeBtnText,
                    {
                      color:
                        settings.themeMode === 'light'
                          ? colors.textPrimary
                          : colors.textSecondary,
                    },
                  ]}
                >
                  {t.themeLight}
                </Text>
              </Pressable>
            </View>
          </View>

          <View
            style={[styles.divider, { backgroundColor: colors.borderSubtle }]}
          />

          {/* Idioma: Português (PT) / English */}
          <View style={styles.optionBlock}>
            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
              {t.languageLabel}
            </Text>
            <View style={styles.segmentedRow}>
              <Pressable
                onPress={() => {
                  void updateSettings({ language: 'pt' });
                }}
                style={[
                  styles.modeBtn,
                  {
                    backgroundColor:
                      settings.language === 'pt'
                        ? colors.primarySoft
                        : colors.surfaceElevated,
                    borderColor:
                      settings.language === 'pt'
                        ? colors.primary
                        : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    {
                      color:
                        settings.language === 'pt'
                          ? colors.textPrimary
                          : colors.textSecondary,
                    },
                  ]}
                >
                  🇵🇹  {t.langPT}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  void updateSettings({ language: 'en' });
                }}
                style={[
                  styles.modeBtn,
                  {
                    backgroundColor:
                      settings.language === 'en'
                        ? colors.primarySoft
                        : colors.surfaceElevated,
                    borderColor:
                      settings.language === 'en'
                        ? colors.primary
                        : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    {
                      color:
                        settings.language === 'en'
                          ? colors.textPrimary
                          : colors.textSecondary,
                    },
                  ]}
                >
                  🇬🇧  {t.langEN}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Secção: Notificações */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t.sectionNotifications}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: colors.primarySoft },
                ]}
              >
                <Ionicons
                  name="notifications-outline"
                  size={19}
                  color={colors.primary}
                />
              </View>
              <View style={styles.settingTextCol}>
                <Text
                  style={[styles.settingTitle, { color: colors.textPrimary }]}
                >
                  {t.paymentRemindersTitle}
                </Text>
                <Text
                  style={[
                    styles.settingSubtitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  {settings.notificationsEnabled
                    ? t.remindersScheduledCount(scheduledCount)
                    : t.remindersDisabled}
                </Text>
              </View>
            </View>
            <Switch
              value={settings.notificationsEnabled}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {settings.notificationsEnabled && (
            <>
              <View
                style={[
                  styles.divider,
                  { backgroundColor: colors.borderSubtle },
                ]}
              />

              {/* Antecedência */}
              <View style={styles.optionBlock}>
                <Text
                  style={[styles.optionLabel, { color: colors.textSecondary }]}
                >
                  {t.advanceNoticeLabel}
                </Text>
                <View style={styles.chipsRow}>
                  {REMINDER_DAYS_VALUES.map((val) => {
                    const selected = settings.reminderDaysBefore === val;
                    return (
                      <Pressable
                        key={val}
                        onPress={() => {
                          void updateSettings({ reminderDaysBefore: val });
                        }}
                        style={[
                          styles.optionChip,
                          {
                            backgroundColor: selected
                              ? colors.primarySoft
                              : colors.surfaceElevated,
                            borderColor: selected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            {
                              color: selected
                                ? colors.textPrimary
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {formatDayOption(val)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: colors.borderSubtle },
                ]}
              />

              {/* Quantas vezes */}
              <View style={styles.optionBlock}>
                <Text
                  style={[styles.optionLabel, { color: colors.textSecondary }]}
                >
                  {t.repeatCountLabel}
                </Text>
                <View style={styles.chipsRow}>
                  {REMINDER_REPEAT_VALUES.map((val) => {
                    const selected = settings.reminderRepeatCount === val;
                    return (
                      <Pressable
                        key={val}
                        onPress={() => {
                          void updateSettings({ reminderRepeatCount: val });
                        }}
                        style={[
                          styles.optionChip,
                          styles.repeatChip,
                          {
                            backgroundColor: selected
                              ? colors.primarySoft
                              : colors.surfaceElevated,
                            borderColor: selected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            {
                              color: selected
                                ? colors.textPrimary
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {formatRepeatOption(val)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: colors.borderSubtle },
                ]}
              />

              {/* Hora */}
              <View style={styles.optionBlock}>
                <Text
                  style={[styles.optionLabel, { color: colors.textSecondary }]}
                >
                  {t.preferredHourLabel}
                </Text>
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
                          {
                            backgroundColor: selected
                              ? colors.primarySoft
                              : colors.surfaceElevated,
                            borderColor: selected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            {
                              color: selected
                                ? colors.textPrimary
                                : colors.textSecondary,
                            },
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
              <View
                style={[
                  styles.summaryPill,
                  { backgroundColor: colors.infoSoft },
                ]}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={15}
                  color={colors.info}
                />
                <Text
                  style={[styles.summaryPillText, { color: colors.infoText }]}
                >
                  {reminderSummary}
                </Text>
              </View>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: colors.borderSubtle },
                ]}
              />
              <View style={styles.inlineBtns}>
                <Pressable
                  onPress={handleTestNotification}
                  style={({ pressed }) => [
                    styles.smallActionBtn,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Ionicons
                    name="paper-plane-outline"
                    size={15}
                    color={colors.primary}
                  />
                  <Text
                    style={[
                      styles.smallActionText,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {t.testReminderBtn}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleReschedule}
                  style={({ pressed }) => [
                    styles.smallActionBtn,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={15}
                    color={colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.smallActionText,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {t.rescheduleBtn}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>

        {/* Secção: Backup JSON */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t.sectionBackup}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={handleExportFile}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { backgroundColor: colors.surfacePressed },
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: colors.successSoft }]}
            >
              <Ionicons
                name="share-outline"
                size={19}
                color={colors.success}
              />
            </View>
            <View style={styles.settingTextCol}>
              <Text
                style={[styles.settingTitle, { color: colors.textPrimary }]}
              >
                {t.exportJsonFile}
              </Text>
              <Text
                style={[
                  styles.settingSubtitle,
                  { color: colors.textSecondary },
                ]}
              >
                {t.exportJsonFileSub}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </Pressable>

          <View
            style={[styles.divider, { backgroundColor: colors.borderSubtle }]}
          />

          <Pressable
            onPress={handleOpenCopyJson}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { backgroundColor: colors.surfacePressed },
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: colors.infoSoft }]}
            >
              <Ionicons name="copy-outline" size={18} color={colors.info} />
            </View>
            <View style={styles.settingTextCol}>
              <Text
                style={[styles.settingTitle, { color: colors.textPrimary }]}
              >
                {t.viewCopyJson}
              </Text>
              <Text
                style={[
                  styles.settingSubtitle,
                  { color: colors.textSecondary },
                ]}
              >
                {t.viewCopyJsonSub}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </Pressable>

          <View
            style={[styles.divider, { backgroundColor: colors.borderSubtle }]}
          />

          <Pressable
            onPress={handleImportFile}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { backgroundColor: colors.surfacePressed },
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: colors.warningSoft }]}
            >
              <Ionicons
                name="document-text-outline"
                size={19}
                color={colors.warning}
              />
            </View>
            <View style={styles.settingTextCol}>
              <Text
                style={[styles.settingTitle, { color: colors.textPrimary }]}
              >
                {t.importJsonFile}
              </Text>
              <Text
                style={[
                  styles.settingSubtitle,
                  { color: colors.textSecondary },
                ]}
              >
                {t.importJsonFileSub}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </Pressable>

          <View
            style={[styles.divider, { backgroundColor: colors.borderSubtle }]}
          />

          <Pressable
            onPress={handleOpenPasteJson}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { backgroundColor: colors.surfacePressed },
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}
            >
              <Ionicons
                name="clipboard-outline"
                size={18}
                color={colors.primary}
              />
            </View>
            <View style={styles.settingTextCol}>
              <Text
                style={[styles.settingTitle, { color: colors.textPrimary }]}
              >
                {t.importPasteJson}
              </Text>
              <Text
                style={[
                  styles.settingSubtitle,
                  { color: colors.textSecondary },
                ]}
              >
                {t.importPasteJsonSub}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </Pressable>
        </View>

        {/* Secção: Gestão de dados */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t.sectionDataManagement}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={handleLoadSamples}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { backgroundColor: colors.surfacePressed },
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}
            >
              <Ionicons
                name="sparkles-outline"
                size={18}
                color={colors.primary}
              />
            </View>
            <View style={styles.settingTextCol}>
              <Text
                style={[styles.settingTitle, { color: colors.textPrimary }]}
              >
                {t.loadSampleDataTitle}
              </Text>
              <Text
                style={[
                  styles.settingSubtitle,
                  { color: colors.textSecondary },
                ]}
              >
                {t.loadSampleDataSub}
              </Text>
            </View>
          </Pressable>

          <View
            style={[styles.divider, { backgroundColor: colors.borderSubtle }]}
          />

          <Pressable
            onPress={handleClearAll}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { backgroundColor: colors.surfacePressed },
            ]}
          >
            <View
              style={[styles.iconWrap, { backgroundColor: colors.dangerSoft }]}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.settingTitle, { color: colors.danger }]}>
                {t.clearAllTitle}
              </Text>
              <Text
                style={[
                  styles.settingSubtitle,
                  { color: colors.textSecondary },
                ]}
              >
                {t.clearAllSub}
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.footerInfo}>
          <Ionicons
            name="lock-closed-outline"
            size={14}
            color={colors.textMuted}
          />
          <Text style={[styles.footerText, { color: colors.textMuted }]}>
            {t.footerLocalNote}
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
          Alert.alert(t.backupRestoredTitle, t.backupRestoredBody(count));
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
  },
  headerTitle: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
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
    fontSize: 15,
    fontWeight: '600',
  },
  settingSubtitle: {
    fontSize: 12,
  },
  divider: {
    height: 1,
    marginHorizontal: 15,
  },
  optionBlock: {
    padding: 15,
    gap: 10,
  },
  optionLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  modeBtnText: {
    fontSize: 13,
    fontWeight: '700',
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
    borderWidth: 1,
  },
  repeatChip: {
    flex: 1,
    alignItems: 'center',
  },
  optionChipText: {
    fontSize: 12,
    fontWeight: '700',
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
  },
  summaryPillText: {
    flex: 1,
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
    borderWidth: 1,
  },
  smallActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
  },
  footerText: {
    fontSize: 12,
  },
});
