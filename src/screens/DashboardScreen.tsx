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
import { CategoryBreakdownCard } from '../components/CategoryBreakdownCard';
import { EmptyState } from '../components/EmptyState';
import { SubscriptionCard } from '../components/SubscriptionCard';
import { SummaryHeader } from '../components/SummaryHeader';
import { useSubscriptions } from '../context/SubscriptionsContext';
import {
  MONTH_NAMES_EN,
  MONTH_NAMES_PT,
  type Subscription,
} from '../types/subscription';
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
    settings,
    colors,
    isDark,
    t,
    isLoading,
    togglePaidCurrentPeriod,
    deleteSubscription,
    updateSettings,
    loadSampleData,
  } = useSubscriptions();

  const [listTab, setListTab] = useState<ListTab>('upcoming');

  const now = new Date();
  const monthNames =
    settings.language === 'en' ? MONTH_NAMES_EN : MONTH_NAMES_PT;
  const currentMonthTitle = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;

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

  const handleToggleTheme = () => {
    void updateSettings({ themeMode: isDark ? 'light' : 'dark' });
  };

  const handleDelete = (subscription: Subscription) => {
    Alert.alert(t.deleteAlertTitle, t.deleteAlertBody(subscription.name), [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () => {
          void deleteSubscription(subscription.id);
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <View
        style={[styles.loadingWrap, { backgroundColor: colors.background }]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          {t.loadingSubscriptions}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {t.appTitle}
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.textSecondary }]}
          >
            {currentMonthTitle}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={handleToggleTheme}
            style={({ pressed }) => [
              styles.themeToggleBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              pressed && { opacity: 0.75 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={isDark ? t.themeLight : t.themeDark}
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={19}
              color={isDark ? colors.warning : colors.primary}
            />
          </Pressable>

          <Pressable
            onPress={onAddNew}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: colors.primary },
              pressed && { opacity: 0.85 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={t.newSubscription}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addBtnText}>{t.btnNew}</Text>
          </Pressable>
        </View>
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
              unpaidCount={upcomingList.length}
              dueSoonSubscriptions={dueSoonSubscriptions}
            />

            {sortedSubscriptions.length > 0 && (
              <View
                style={[
                  styles.tabsContainer,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Pressable
                  onPress={() => setListTab('upcoming')}
                  style={[
                    styles.tabPill,
                    listTab === 'upcoming' && {
                      backgroundColor: colors.primary,
                    },
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: listTab === 'upcoming' }}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      {
                        color:
                          listTab === 'upcoming'
                            ? '#FFFFFF'
                            : colors.textSecondary,
                      },
                      listTab === 'upcoming' && { fontWeight: '700' },
                    ]}
                  >
                    {t.tabUpcoming}
                  </Text>
                  <View
                    style={[
                      styles.tabCountBadge,
                      {
                        backgroundColor:
                          listTab === 'upcoming'
                            ? 'rgba(255, 255, 255, 0.22)'
                            : colors.surfaceElevated,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabCountText,
                        {
                          color:
                            listTab === 'upcoming'
                              ? '#FFFFFF'
                              : colors.textSecondary,
                        },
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
                    listTab === 'previous' && {
                      backgroundColor: colors.primary,
                    },
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: listTab === 'previous' }}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      {
                        color:
                          listTab === 'previous'
                            ? '#FFFFFF'
                            : colors.textSecondary,
                      },
                      listTab === 'previous' && { fontWeight: '700' },
                    ]}
                  >
                    {t.tabPrevious}
                  </Text>
                  <View
                    style={[
                      styles.tabCountBadge,
                      {
                        backgroundColor:
                          listTab === 'previous'
                            ? 'rgba(255, 255, 255, 0.22)'
                            : colors.surfaceElevated,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabCountText,
                        {
                          color:
                            listTab === 'previous'
                              ? '#FFFFFF'
                              : colors.textSecondary,
                        },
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
              onAddNew={onAddNew}
              onLoadSamples={() => {
                void loadSampleData();
              }}
            />
          ) : listTab === 'upcoming' ? (
            <View
              style={[
                styles.tabEmptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.allPaidIcon,
                  { backgroundColor: colors.successSoft },
                ]}
              >
                <Ionicons
                  name="checkmark-done-outline"
                  size={28}
                  color={colors.success}
                />
              </View>
              <Text
                style={[styles.tabEmptyTitle, { color: colors.textPrimary }]}
              >
                {t.allPaidTitle}
              </Text>
              <Text
                style={[styles.tabEmptySub, { color: colors.textSecondary }]}
              >
                {t.allPaidSub}
              </Text>
              <Pressable
                onPress={() => setListTab('previous')}
                style={({ pressed }) => [
                  styles.switchTabBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text
                  style={[
                    styles.switchTabBtnText,
                    { color: colors.textPrimary },
                  ]}
                >
                  {t.viewPrevious}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View
              style={[
                styles.tabEmptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.neutralIcon,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <Ionicons
                  name="time-outline"
                  size={26}
                  color={colors.textSecondary}
                />
              </View>
              <Text
                style={[styles.tabEmptyTitle, { color: colors.textPrimary }]}
              >
                {t.noPreviousTitle}
              </Text>
              <Text
                style={[styles.tabEmptySub, { color: colors.textSecondary }]}
              >
                {t.noPreviousSub}
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          sortedSubscriptions.length > 0 ? (
            <CategoryBreakdownCard
              subscriptions={sortedSubscriptions}
              monthlyTotal={totals.monthlyTotal}
            />
          ) : undefined
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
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
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeToggleBtn: {
    width: 39,
    height: 39,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
    borderRadius: 15,
    padding: 4,
    borderWidth: 1,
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
  tabPillText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabCountBadge: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabCountText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tabEmptyCard: {
    alignItems: 'center',
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
  },
  allPaidIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  neutralIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  tabEmptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  tabEmptySub: {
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
    borderWidth: 1,
  },
  switchTabBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
