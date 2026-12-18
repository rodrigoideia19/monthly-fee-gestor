import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSubscriptions } from '../context/SubscriptionsContext';

interface JsonBackupModalProps {
  visible: boolean;
  mode: 'export' | 'import';
  initialJson?: string;
  onClose: () => void;
  onImportConfirm: (jsonText: string) => Promise<void>;
}

export const JsonBackupModal: React.FC<JsonBackupModalProps> = ({
  visible,
  mode,
  initialJson = '',
  onClose,
  onImportConfirm,
}) => {
  const { colors, t } = useSubscriptions();
  const [text, setText] = useState(initialJson);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setText(mode === 'export' ? initialJson : '');
    }
  }, [visible, mode, initialJson]);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(text);
    Alert.alert(t.copiedTitle, t.copiedBody);
  };

  const handlePaste = async () => {
    const content = await Clipboard.getStringAsync();
    if (content) {
      setText(content);
    } else {
      Alert.alert(t.clipboardEmptyTitle, t.clipboardEmptyBody);
    }
  };

  const handleImport = async () => {
    if (!text.trim()) {
      Alert.alert(t.jsonEmptyTitle, t.jsonEmptyBody);
      return;
    }

    try {
      setSubmitting(true);
      await onImportConfirm(text);
      onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : t.backupImportErrorFallback;
      Alert.alert(t.backupImportErrorTitle, message);
    } finally {
      setSubmitting(false);
    }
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
          <View
            style={[styles.header, { borderBottomColor: colors.borderSubtle }]}
          >
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {mode === 'export'
                ? t.jsonModalExportTitle
                : t.jsonModalImportTitle}
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            {mode === 'export' ? t.jsonModalExportHint : t.jsonModalImportHint}
          </Text>

          <TextInput
            value={text}
            onChangeText={setText}
            editable={mode === 'import'}
            multiline
            textAlignVertical="top"
            placeholder='{"version": 1, "subscriptions": [...]}'
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              styles.textArea,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />

          <View style={styles.footer}>
            {mode === 'export' ? (
              <Pressable
                onPress={handleCopy}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.primary },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="copy-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>{t.copyJsonBtn}</Text>
              </Pressable>
            ) : (
              <View style={styles.importActions}>
                <Pressable
                  onPress={handlePaste}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Ionicons
                    name="clipboard-outline"
                    size={17}
                    color={colors.textPrimary}
                  />
                  <Text
                    style={[
                      styles.secondaryBtnText,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {t.pasteBtn}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleImport}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    styles.flex,
                    { backgroundColor: colors.primary },
                    (pressed || submitting) && { opacity: 0.8 },
                  ]}
                >
                  <Ionicons
                    name="cloud-download-outline"
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.primaryBtnText}>
                    {submitting ? t.importingBtn : t.restoreBackupBtn}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
  },
  textArea: {
    flex: 1,
    marginHorizontal: 20,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 12,
  },
  footer: {
    padding: 20,
  },
  importActions: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
