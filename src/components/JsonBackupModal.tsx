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
import { COLORS } from '../theme/colors';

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
  const [text, setText] = useState(initialJson);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setText(mode === 'export' ? initialJson : '');
    }
  }, [visible, mode, initialJson]);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(text);
    Alert.alert(
      'Copiado',
      'O backup JSON foi copiado para a área de transferência.',
    );
  };

  const handlePaste = async () => {
    const content = await Clipboard.getStringAsync();
    if (content) {
      setText(content);
    } else {
      Alert.alert(
        'Área de transferência vazia',
        'Não foi encontrado texto para colar.',
      );
    }
  };

  const handleImport = async () => {
    if (!text.trim()) {
      Alert.alert('JSON vazio', 'Cola primeiro o conteúdo do teu backup JSON.');
      return;
    }

    try {
      setSubmitting(true);
      await onImportConfirm(text);
      onClose();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Não foi possível importar o JSON.';
      Alert.alert('Erro na importação', message);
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
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <Text style={styles.title}>
              {mode === 'export'
                ? 'Backup em JSON'
                : 'Importar backup (Colar JSON)'}
            </Text>
            <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.hint}>
            {mode === 'export'
              ? 'Podes copiar este JSON para guardar nas Notas, iCloud ou computador.'
              : 'Cola abaixo o conteúdo de um ficheiro de backup exportado anteriormente. Os dados atuais serão substituídos.'}
          </Text>

          <TextInput
            value={text}
            onChangeText={setText}
            editable={mode === 'import'}
            multiline
            textAlignVertical="top"
            placeholder='{"version": 1, "subscriptions": [...]}'
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.textArea}
          />

          <View style={styles.footer}>
            {mode === 'export' ? (
              <Pressable
                onPress={handleCopy}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="copy-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Copiar JSON</Text>
              </Pressable>
            ) : (
              <View style={styles.importActions}>
                <Pressable
                  onPress={handlePaste}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Ionicons
                    name="clipboard-outline"
                    size={17}
                    color={COLORS.textPrimary}
                  />
                  <Text style={styles.secondaryBtnText}>Colar</Text>
                </Pressable>

                <Pressable
                  onPress={handleImport}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    styles.flex,
                    (pressed || submitting) && { opacity: 0.8 },
                  ]}
                >
                  <Ionicons
                    name="cloud-download-outline"
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.primaryBtnText}>
                    {submitting ? 'A importar...' : 'Restaurar backup'}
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
    backgroundColor: COLORS.background,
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
    borderBottomColor: COLORS.borderSubtle,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    color: COLORS.textSecondary,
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.primary,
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
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
});
