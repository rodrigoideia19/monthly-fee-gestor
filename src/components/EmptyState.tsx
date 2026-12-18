import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSubscriptions } from '../context/SubscriptionsContext';

interface EmptyStateProps {
  onAddNew: () => void;
  onLoadSamples?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  onAddNew,
  onLoadSamples,
}) => {
  const { colors, t } = useSubscriptions();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View
        style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}
      >
        <Ionicons
          name="calendar-clear-outline"
          size={30}
          color={colors.primary}
        />
      </View>

      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {t.emptyTitle}
      </Text>

      <Text style={[styles.description, { color: colors.textSecondary }]}>
        {t.emptySub}
      </Text>

      <View style={styles.actions}>
        <Pressable
          onPress={onAddNew}
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>{t.addFirstCta}</Text>
        </Pressable>

        {onLoadSamples && (
          <Pressable
            onPress={onLoadSamples}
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
              name="sparkles-outline"
              size={16}
              color={colors.textSecondary}
            />
            <Text
              style={[styles.secondaryBtnText, { color: colors.textSecondary }]}
            >
              {t.loadSamplesCta}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    marginTop: 8,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  actions: {
    width: '100%',
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
