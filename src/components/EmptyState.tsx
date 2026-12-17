import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

interface EmptyStateProps {
  isFiltered: boolean;
  onAddNew: () => void;
  onLoadSamples?: () => void;
  onResetFilter?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  isFiltered,
  onAddNew,
  onLoadSamples,
  onResetFilter,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons
          name={isFiltered ? 'filter-outline' : 'calendar-clear-outline'}
          size={30}
          color={COLORS.primary}
        />
      </View>

      <Text style={styles.title}>
        {isFiltered
          ? 'Sem mensalidades neste filtro'
          : 'Ainda não tens mensalidades'}
      </Text>

      <Text style={styles.description}>
        {isFiltered
          ? 'Nenhuma subscrição corresponde ao filtro selecionado.'
          : 'Adiciona as tuas subscrições e despesas fixas para acompanhar o total mensal, anual e receber alertas 2 dias antes.'}
      </Text>

      {isFiltered ? (
        <Pressable
          onPress={onResetFilter}
          style={({ pressed }) => [
            styles.secondaryBtn,
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={styles.secondaryBtnText}>Mostrar todas</Text>
        </Pressable>
      ) : (
        <View style={styles.actions}>
          <Pressable
            onPress={onAddNew}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>
              Adicionar primeira mensalidade
            </Text>
          </Pressable>

          {onLoadSamples && (
            <Pressable
              onPress={onLoadSamples}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Ionicons
                name="sparkles-outline"
                size={16}
                color={COLORS.textSecondary}
              />
              <Text style={styles.secondaryBtnText}>
                Carregar exemplos para testar
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 8,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    color: COLORS.textSecondary,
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
    backgroundColor: COLORS.primary,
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
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
  },
  secondaryBtnText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
});
