import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

export type DashboardFilter =
  | 'all'
  | 'due_soon'
  | 'unpaid'
  | 'paid'
  | 'to_cancel';

interface FilterBarProps {
  activeFilter: DashboardFilter;
  onSelectFilter: (filter: DashboardFilter) => void;
  counts: Record<DashboardFilter, number>;
}

const FILTER_OPTIONS: { key: DashboardFilter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'due_soon', label: 'Próx. 3 dias' },
  { key: 'unpaid', label: 'Por pagar' },
  { key: 'paid', label: 'Pagas' },
  { key: 'to_cancel', label: 'A cancelar' },
];

export const FilterBar: React.FC<FilterBarProps> = ({
  activeFilter,
  onSelectFilter,
  counts,
}) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      style={styles.wrapper}
    >
      {FILTER_OPTIONS.map((item) => {
        const selected = activeFilter === item.key;
        const count = counts[item.key];
        const isUrgent = item.key === 'due_soon' && count > 0;

        return (
          <Pressable
            key={item.key}
            onPress={() => onSelectFilter(item.key)}
            style={({ pressed }) => [
              styles.chip,
              selected && styles.chipSelected,
              !selected && isUrgent && styles.chipUrgent,
              pressed && { opacity: 0.8 },
            ]}
          >
            {isUrgent && !selected && <View style={styles.urgentDot} />}
            <Text
              style={[
                styles.chipText,
                selected && styles.chipTextSelected,
                !selected && isUrgent && styles.chipTextUrgent,
              ]}
            >
              {item.label}
            </Text>
            <View
              style={[
                styles.badge,
                selected && styles.badgeSelected,
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  selected && styles.badgeTextSelected,
                ]}
              >
                {count}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
    marginHorizontal: -16,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipUrgent: {
    borderColor: COLORS.warningBorder,
    backgroundColor: COLORS.warningSoft,
  },
  urgentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.warning,
  },
  chipText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  chipTextUrgent: {
    color: '#FDE68A',
  },
  badge: {
    minWidth: 20,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSelected: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  badgeText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextSelected: {
    color: '#FFFFFF',
  },
});
