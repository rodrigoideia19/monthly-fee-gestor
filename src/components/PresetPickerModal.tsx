import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  PRESET_GROUPS,
  type PresetGroup,
  SUBSCRIPTION_PRESETS,
  type SubscriptionPreset,
} from '../data/presets';
import { COLORS } from '../theme/colors';
import { formatEuro } from '../utils/currency';
import { ServiceAvatar } from './ServiceAvatar';

interface PresetPickerModalProps {
  visible: boolean;
  selectedPresetId?: string;
  onClose: () => void;
  onSelectPreset: (preset: SubscriptionPreset) => void;
  onSelectCustom: () => void;
}

export const PresetPickerModal: React.FC<PresetPickerModalProps> = ({
  visible,
  selectedPresetId,
  onClose,
  onSelectPreset,
  onSelectCustom,
}) => {
  const [query, setQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState<PresetGroup | 'Todos'>(
    'Todos',
  );

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SUBSCRIPTION_PRESETS.filter((item) => {
      if (activeGroup !== 'Todos' && item.group !== activeGroup) {
        return false;
      }
      if (!q) {
        return true;
      }
      const haystack =
        `${item.name} ${item.group} ${item.category} ${item.keywords ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [query, activeGroup]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Text style={styles.title}>Escolher serviço</Text>
          <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
            <Ionicons name="close" size={21} color={COLORS.textSecondary} />
          </Pressable>
        </View>

        {/* Barra de pesquisa */}
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Pesquisar (ex: Spotify, Solinca, Google AI, DIGI...)"
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={6}>
              <Ionicons
                name="close-circle"
                size={17}
                color={COLORS.textMuted}
              />
            </Pressable>
          )}
        </View>

        {/* Filtro por grupo */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.groupsContent}
          style={styles.groupsScroll}
        >
          {(['Todos', ...PRESET_GROUPS] as const).map((group) => {
            const selected = activeGroup === group;
            return (
              <Pressable
                key={group}
                onPress={() => setActiveGroup(group)}
                style={[
                  styles.groupChip,
                  selected && styles.groupChipSelected,
                ]}
              >
                <Text
                  style={[
                    styles.groupChipText,
                    selected && styles.groupChipTextSelected,
                  ]}
                >
                  {group}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <FlatList
          data={filteredPresets}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <Pressable
              onPress={() => {
                onSelectCustom();
                onClose();
              }}
              style={({ pressed }) => [
                styles.customBanner,
                pressed && { opacity: 0.85 },
              ]}
            >
              <View style={styles.customIconWrap}>
                <Ionicons
                  name="image-outline"
                  size={20}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.customTextCol}>
                <Text style={styles.customTitle}>
                  Subscrição personalizada
                </Text>
                <Text style={styles.customSubtitle}>
                  Escreve o nome que quiseres e adiciona a tua própria foto
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textMuted}
              />
            </Pressable>
          }
          renderItem={({ item }) => {
            const isSelected = selectedPresetId === item.id;
            return (
              <Pressable
                onPress={() => {
                  onSelectPreset(item);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.row,
                  isSelected && styles.rowSelected,
                  pressed && styles.rowPressed,
                ]}
              >
                <ServiceAvatar
                  category={item.category}
                  presetId={item.id}
                  size={42}
                />

                <View style={styles.rowInfo}>
                  <Text style={styles.rowName}>{item.name}</Text>
                  <Text style={styles.rowMeta}>
                    {item.group} · {item.category}
                  </Text>
                </View>

                <View style={styles.rowRight}>
                  <Text style={styles.rowPrice}>
                    {formatEuro(item.defaultAmount)}
                  </Text>
                  <Text style={styles.rowCycle}>
                    {item.defaultCycle === 'annual' ? '/ano' : '/mês'}
                  </Text>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>
                Nenhum serviço encontrado para &quot;{query}&quot;
              </Text>
              <Text style={styles.emptySub}>
                Usa a opção &quot;Subscrição personalizada&quot; acima para criar
                qualquer serviço com foto própria.
              </Text>
            </View>
          }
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 15,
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
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  groupsScroll: {
    flexGrow: 0,
    marginTop: 12,
    marginBottom: 8,
  },
  groupsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  groupChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  groupChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  groupChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  groupChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 28,
    gap: 8,
  },
  customBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    marginBottom: 8,
  },
  customIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customTextCol: {
    flex: 1,
    gap: 2,
  },
  customTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  customSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 15,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  rowPressed: {
    backgroundColor: COLORS.surfacePressed,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  rowMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  rowRight: {
    alignItems: 'flex-end',
  },
  rowPrice: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  rowCycle: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  emptyWrap: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});
