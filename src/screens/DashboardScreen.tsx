import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { EmptyState } from '../components/EmptyState';
import { type DashboardFilter, FilterBar } from '../components/FilterBar';
import { SubscriptionCard } from '../components/SubscriptionCard';
import { SummaryHeader } from '../components/SummaryHeader';
import { useSubscriptions } from '../context/SubscriptionsContext';
import { COLORS } from '../theme/colors';
import { MONTH_NAMES_PT, type Subscription } from '../types/subscription';
import { isDueWithinDays, isPaidForCurrentPeriod } from '../utils/dates';

interface DashboardScreenProps {
  onAddNew: () => void;
  onEdit: (subscription: Subscription) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onAddNew,
  onEdit,
}) => {
  const {
    sortedSubscriptions,
    dueSoonSubscriptions,
    totals,
    isLoading,
    togglePaidCurrentPeriod,
    deleteSubscription,
    loadSampleData,
  } = useSubscriptions();

  const [activeFilter, setActiveFilter] = useState<DashboardFilter>('all');

  const now = new Date();
  const currentMonthTitle = `${MONTH_NAMES_PT[now.getMonth()]} ${now.getFullYear()}`;

  const filterCounts = useMemo<Record<DashboardFilter, number>>(() => {
    let unpaid = 0;
    let paid = 0;
    let toCancel = 0;

    for (const sub of sortedSubscriptions) {
      if (isPaidForCurrentPeriod(sub)) {
        paid += 1;
      } else {
        unpaid += 1;
      }
      if (sub.status === 'A cancelar') {
        toCancel += 1;
      }
    }

    return {
      all: sortedSubscriptions.length,
      due_soon: dueSoonSubscriptions.length,
      unpaid,
      paid,
      to_cancel: toCancel,
    };
  }, [sortedSubscriptions, dueSoonSubscriptions]);

  const filteredList = useMemo(() => {
    switch (activeFilter) {
      case 'due_soon':
        return sortedSubscriptions.filter((s) => isDueWithinDays(s, 3));
      case 'unpaid':
        return sortedSubscriptions.filter((s) => !isPaidForCurrentPeriod(s));
      case 'paid':
        return sortedSubscriptions.filter((s) => isPaidForCurrentPeriod(s));
      case 'to_cancel':
        return sortedSubscriptions.filter((s) => s.status === 'A cancelar');
      case 'all':
      default:
        return sortedSubscriptions;
    }
  }, [sortedSubscriptions, activeFilter]);

  const handleDelete = (subscription: Subscription) => {
    Alert.alert(
      'Apagar mensalidade',
      `Tens a certeza de que queres apagar "${subscription.name}"? Esta ação não pode ser anulada.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar',
          style: 'destructive',
          onPress: () => {
            void deleteSubscription(subscription.id);
          },
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>A carregar mensalidades...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Mensalidades</Text>
          <Text style={styles.headerSubtitle}>{currentMonthTitle}</Text>
        </View>

        <Pressable
          onPress={onAddNew}
          style={({ pressed }) => [
            styles.addBtn,
            pressed && { opacity: 0.85 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Adicionar mensalidade"
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Nova</Text>
        </Pressable>
      </View>

      <FlatList
        data={filteredList}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <SummaryHeader
              totals={totals}
              totalCount={sortedSubscriptions.length}
              dueSoonSubscriptions={dueSoonSubscriptions}
            />

            {sortedSubscriptions.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Próximos pagamentos</Text>
                  <Text style={styles.sectionHint}>
                    Ordenado por data de débito
                  </Text>
                </View>

                <FilterBar
                  activeFilter={activeFilter}
                  onSelectFilter={setActiveFilter}
                  counts={filterCounts}
                />
              </>
            )}
          </>
        }
        renderItem={({ item }) => (
          <SubscriptionCard
            subscription={item}
            onTogglePaid={(sub) => {
              void togglePaidCurrentPeriod(sub.id);
            }}
            onEdit={onEdit}
            onDelete={handleDelete}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            isFiltered={sortedSubscriptions.length > 0}
            onAddNew={onAddNew}
            onLoadSamples={
              sortedSubscriptions.length === 0
                ? () => {
                    void loadSampleData();
                  }
                : undefined
            }
            onResetFilter={() => setActiveFilter('all')}
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingWrap: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  sectionHint: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
