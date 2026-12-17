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
import { SubscriptionCard } from '../components/SubscriptionCard';
import { SummaryHeader } from '../components/SummaryHeader';
import { useSubscriptions } from '../context/SubscriptionsContext';
import { COLORS } from '../theme/colors';
import { MONTH_NAMES_PT, type Subscription } from '../types/subscription';
import { isPaidForCurrentPeriod } from '../utils/dates';

type ListTab = 'upcoming' | 'previous';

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

  const [listTab, setListTab] = useState<ListTab>('upcoming');

  const now = new Date();
  const currentMonthTitle = `${MONTH_NAMES_PT[now.getMonth()]} ${now.getFullYear()}`;

  const { upcomingList, previousList } = useMemo(() => {
    const upcoming: Subscription[] = [];
    const previous: Subscription[] = [];

    for (const sub of sortedSubscriptions) {
      if (isPaidForCurrentPeriod(sub)) {
        previous.push(sub);
      } else {
        upcoming.push(sub);
      }
    }

    return { upcomingList: upcoming, previousList: previous };
  }, [sortedSubscriptions]);

  const displayedList = listTab === 'upcoming' ? upcomingList : previousList;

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
      {/* Cabeçalho minimalista */}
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
        data={displayedList}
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
              <View style={styles.tabsContainer}>
                <Pressable
                  onPress={() => setListTab('upcoming')}
                  style={[
                    styles.tabPill,
                    listTab === 'upcoming' && styles.tabPillActive,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: listTab === 'upcoming' }}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      listTab === 'upcoming' && styles.tabPillTextActive,
                    ]}
                  >
                    Por vir
                  </Text>
                  <View
                    style={[
                      styles.tabCountBadge,
                      listTab === 'upcoming' && styles.tabCountBadgeActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabCountText,
                        listTab === 'upcoming' && styles.tabCountTextActive,
                      ]}
                    >
                      {upcomingList.length}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => setListTab('previous')}
                  style={[
                    styles.tabPill,
                    listTab === 'previous' && styles.tabPillActive,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: listTab === 'previous' }}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      listTab === 'previous' && styles.tabPillTextActive,
                    ]}
                  >
                    Anteriores
                  </Text>
                  <View
                    style={[
                      styles.tabCountBadge,
                      listTab === 'previous' && styles.tabCountBadgeActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabCountText,
                        listTab === 'previous' && styles.tabCountTextActive,
                      ]}
                    >
                      {previousList.length}
                    </Text>
                  </View>
                </Pressable>
              </View>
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
          sortedSubscriptions.length === 0 ? (
            <EmptyState
              isFiltered={false}
              onAddNew={onAddNew}
              onLoadSamples={() => {
                void loadSampleData();
              }}
            />
          ) : listTab === 'upcoming' ? (
            <View style={styles.tabEmptyCard}>
              <View style={styles.allPaidIcon}>
                <Ionicons
                  name="checkmark-done-outline"
                  size={28}
                  color={COLORS.success}
                />
              </View>
              <Text style={styles.tabEmptyTitle}>Tudo pago este mês!</Text>
              <Text style={styles.tabEmptySub}>
                Todas as tuas mensalidades estão na aba &quot;Anteriores&quot;.
              </Text>
              <Pressable
                onPress={() => setListTab('previous')}
                style={({ pressed }) => [
                  styles.switchTabBtn,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={styles.switchTabBtnText}>Ver anteriores</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.tabEmptyCard}>
              <View style={styles.neutralIcon}>
                <Ionicons
                  name="time-outline"
                  size={26}
                  color={COLORS.textSecondary}
                />
              </View>
              <Text style={styles.tabEmptyTitle}>
                Sem pagamentos concluídos
              </Text>
              <Text style={styles.tabEmptySub}>
                Quando marcares uma subscrição como paga em &quot;Por vir&quot;,
                ela passa automaticamente para aqui.
              </Text>
            </View>
          )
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
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.6,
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
    borderRadius: 13,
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
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: 11,
  },
  tabPillActive: {
    backgroundColor: COLORS.primary,
  },
  tabPillText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  tabPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tabCountBadge: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabCountBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  tabCountText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  tabCountTextActive: {
    color: '#FFFFFF',
  },
  tabEmptyCard: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  allPaidIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  neutralIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  tabEmptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  tabEmptySub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 5,
  },
  switchTabBtn: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  switchTabBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
});
