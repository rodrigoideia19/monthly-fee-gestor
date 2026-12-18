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
import { useSubscriptions } from '../context/SubscriptionsContext';
import {
  getPresetDisplayName,
  PRESET_GROUPS,
  type PresetGroup,
  SUBSCRIPTION_PRESETS,
  type SubscriptionPreset,
} from '../data/presets';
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
  const { colors, settings, t } = useSubscriptions();
  const [query, setQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState<PresetGroup | 'ALL'>('ALL');

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SUBSCRIPTION_PRESETS.filter((item) => {
      if (activeGroup !== 'ALL' && item.group !== activeGroup) {
        return false;
      }
      if (!q) {
        return true;
      }
      const haystack =
        `${item.name} ${item.nameEn ?? ''} ${item.group} ${t.presetGroups[item.group]} ${item.category} ${t.categories[item.category]} ${item.keywords ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [query, activeGroup, t]);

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
        <View
          style={[styles.header, { borderBottomColor: colors.borderSubtle }]}
        >
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {t.chooseServiceTitle}
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            style={[
              styles.closeBtn,
              { backgroundColor: colors.surfaceElevated },
            ]}
          >
            <Ionicons name="close" size={21} color={colors.textSecondary} />
          </Pressable>
        </View>

        {/* Barra de pesquisa */}
        <View
          style={[
            styles.searchWrap,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.searchPlaceholder}
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.textPrimary }]}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={6}>
              <Ionicons
                name="close-circle"
                size={17}
                color={colors.textMuted}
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
          {(['ALL', ...PRESET_GROUPS] as const).map((group) => {
            const selected = activeGroup === group;
            const label =
              group === 'ALL' ? t.allGroups : t.presetGroups[group];
            return (
              <Pressable
                key={group}
                onPress={() => setActiveGroup(group)}
                style={[
                  styles.groupChip,
                  {
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.groupChipText,
                    { color: selected ? '#FFFFFF' : colors.textSecondary },
                    selected && { fontWeight: '700' },
                  ]}
                >
                  {label}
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
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryBorder,
                },
                pressed && { opacity: 0.85 },
              ]}
            >
              <View
                style={[
                  styles.customIconWrap,
                  { backgroundColor: colors.surface },
                ]}
              >
                <Ionicons
                  name="image-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={styles.customTextCol}>
                <Text
                  style={[styles.customTitle, { color: colors.textPrimary }]}
                >
                  {t.customSubscriptionBannerTitle}
                </Text>
                <Text
                  style={[
                    styles.customSubtitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  {t.customSubscriptionBannerSub}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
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
                  {
                    backgroundColor: pressed
                      ? colors.surfacePressed
                      : isSelected
                        ? colors.primarySoft
                        : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <ServiceAvatar
                  category={item.category}
                  presetId={item.id}
                  size={42}
                  colors={colors}
                />

                <View style={styles.rowInfo}>
                  <Text style={[styles.rowName, { color: colors.textPrimary }]}>
                    {getPresetDisplayName(item, settings.language)}
                  </Text>
                  <Text
                    style={[styles.rowMeta, { color: colors.textSecondary }]}
                  >
                    {t.presetGroups[item.group]} · {t.categories[item.category]}
                  </Text>
                </View>

                <View style={styles.rowRight}>
                  <Text
                    style={[styles.rowPrice, { color: colors.textPrimary }]}
                  >
                    {formatEuro(item.defaultAmount)}
                  </Text>
                  <Text style={[styles.rowCycle, { color: colors.textMuted }]}>
                    {item.defaultCycle === 'annual' ? t.perYear : t.perMonth}
                  </Text>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {t.noServiceFound(query)}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                {t.noServiceFoundSub}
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 15,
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
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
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
    borderWidth: 1,
  },
  groupChipText: {
    fontSize: 12,
    fontWeight: '600',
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
    borderWidth: 1,
    marginBottom: 8,
  },
  customIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customTextCol: {
    flex: 1,
    gap: 2,
  },
  customTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  customSubtitle: {
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    fontSize: 15,
    fontWeight: '700',
  },
  rowMeta: {
    fontSize: 12,
  },
  rowRight: {
    alignItems: 'flex-end',
  },
  rowPrice: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowCycle: {
    fontSize: 11,
  },
  emptyWrap: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});
