import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { DebtCard } from '../components/DebtCard';
import { PartialPaymentModal } from '../components/PartialPaymentModal';
import { useSubscriptions } from '../context/SubscriptionsContext';
import type { DebtInput, DebtItem } from '../types/debt';
import { formatEuro } from '../utils/currency';
import { DebtFormModal } from './DebtFormModal';

type DebtListTab = 'pending' | 'settled';

export const DebtsScreen: React.FC = () => {
  const {
    debts,
    pendingDebts,
    settledDebts,
    debtTotals,
    colors,
    t,
    addDebt,
    updateDebt,
    deleteDebt,
    payNextInstallment,
    payPartialDebt,
    toggleSettleDebt,
  } = useSubscriptions();

  const [listTab, setListTab] = useState<DebtListTab>('pending');
  const [formVisible, setFormVisible] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtItem | null>(null);
  const [partialTarget, setPartialTarget] = useState<DebtItem | null>(null);

  const displayedList = listTab === 'pending' ? pendingDebts : settledDebts;

  const openAddForm = () => {
    setEditingDebt(null);
    setFormVisible(true);
  };

  const openEditForm = (debt: DebtItem) => {
    setEditingDebt(debt);
    setFormVisible(true);
  };

  const handleSave = async (input: DebtInput, editingId?: string) => {
    if (editingId) {
      await updateDebt(editingId, input);
    } else {
      await addDebt(input);
    }
  };

  const handleDelete = (debt: DebtItem) => {
    Alert.alert(t.debtsDeleteAlertTitle, t.debtsDeleteAlertBody(debt.creditor), [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () => {
          void deleteDebt(debt.id);
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {t.debtsTitle}
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.textSecondary }]}
          >
            {t.debtsSubtitle}
          </Text>
        </View>

        <Pressable
          onPress={openAddForm}
          style={({ pressed }) => [
            styles.addBtn,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.85 },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t.debtFormNewTitle}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.addBtnText}>{t.btnNew}</Text>
        </Pressable>
      </View>

      <FlatList
        data={displayedList}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* Cartão Resumo das Dívidas */}
            <View
              style={[
                styles.heroCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.heroTopRow}>
                <Text
                  style={[styles.heroLabel, { color: colors.textSecondary }]}
                >
                  {t.debtsTotalRemaining}
                </Text>
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor:
                        debtTotals.pendingCount > 0
                          ? colors.primarySoft
                          : colors.successSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      {
                        color:
                          debtTotals.pendingCount > 0
                            ? colors.primary
                            : colors.successText,
                      },
                    ]}
                  >
                    {t.debtsPendingBadge(debtTotals.pendingCount)}
                  </Text>
                </View>
              </View>

              <Text style={[styles.heroAmount, { color: colors.textPrimary }]}>
                {formatEuro(debtTotals.totalRemaining)}
              </Text>

              <View
                style={[
                  styles.metricsRow,
                  { borderTopColor: colors.borderSubtle },
                ]}
              >
                <View style={styles.metricBox}>
                  <Text
                    style={[styles.metricLabel, { color: colors.textMuted }]}
                  >
                    {t.debtsPeopleLabel}
                  </Text>
                  <Text
                    style={[styles.metricValue, { color: colors.textPrimary }]}
                  >
                    {formatEuro(debtTotals.peopleRemaining)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.metricDivider,
                    { backgroundColor: colors.borderSubtle },
                  ]}
                />

                <View style={styles.metricBox}>
                  <Text
                    style={[styles.metricLabel, { color: colors.textMuted }]}
                  >
                    {t.debtsInstallmentsLabel}
                  </Text>
                  <Text
                    style={[styles.metricValue, { color: colors.textPrimary }]}
                  >
                    {formatEuro(debtTotals.installmentsRemaining)}
                  </Text>
                </View>
              </View>
            </View>

            {/* 2 Abas limpas: Em falta / Liquidadas */}
            {debts.length > 0 && (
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
                  onPress={() => setListTab('pending')}
                  style={[
                    styles.tabPill,
                    listTab === 'pending' && {
                      backgroundColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      {
                        color:
                          listTab === 'pending'
                            ? '#FFFFFF'
                            : colors.textSecondary,
                      },
                      listTab === 'pending' && { fontWeight: '700' },
                    ]}
                  >
                    {t.debtsTabPending}
                  </Text>
                  <View
                    style={[
                      styles.tabCountBadge,
                      {
                        backgroundColor:
                          listTab === 'pending'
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
                            listTab === 'pending'
                              ? '#FFFFFF'
                              : colors.textSecondary,
                        },
                      ]}
                    >
                      {pendingDebts.length}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => setListTab('settled')}
                  style={[
                    styles.tabPill,
                    listTab === 'settled' && {
                      backgroundColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      {
                        color:
                          listTab === 'settled'
                            ? '#FFFFFF'
                            : colors.textSecondary,
                      },
                      listTab === 'settled' && { fontWeight: '700' },
                    ]}
                  >
                    {t.debtsTabSettled}
                  </Text>
                  <View
                    style={[
                      styles.tabCountBadge,
                      {
                        backgroundColor:
                          listTab === 'settled'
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
                            listTab === 'settled'
                              ? '#FFFFFF'
                              : colors.textSecondary,
                        },
                      ]}
                    >
                      {settledDebts.length}
                    </Text>
                  </View>
                </Pressable>
              </View>
            )}
          </>
        }
        renderItem={({ item }) => (
          <DebtCard
            debt={item}
            onEdit={openEditForm}
            onDelete={handleDelete}
            onPayNextInstallment={(d) => {
              void payNextInstallment(d.id);
            }}
            onOpenPartialPay={(d) => setPartialTarget(d)}
            onToggleSettle={(d) => {
              void toggleSettleDebt(d.id);
            }}
          />
        )}
        ListEmptyComponent={
          debts.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: colors.primarySoft },
                ]}
              >
                <Ionicons
                  name="swap-horizontal-outline"
                  size={28}
                  color={colors.primary}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {t.debtsEmptyTitle}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                {t.debtsEmptySub}
              </Text>
              <Pressable
                onPress={openAddForm}
                style={({ pressed }) => [
                  styles.emptyCtaBtn,
                  { backgroundColor: colors.primary },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                <Text style={styles.emptyCtaText}>{t.debtsAddFirstCta}</Text>
              </Pressable>
            </View>
          ) : listTab === 'pending' ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: colors.successSoft },
                ]}
              >
                <Ionicons
                  name="checkmark-done-outline"
                  size={28}
                  color={colors.success}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {t.debtsAllSettledTitle}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                {t.debtsAllSettledSub}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <Ionicons
                  name="time-outline"
                  size={26}
                  color={colors.textSecondary}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {t.debtsNoSettledTitle}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                {t.debtsNoSettledSub}
              </Text>
            </View>
          )
        }
      />

      <DebtFormModal
        visible={formVisible}
        editingDebt={editingDebt}
        onClose={() => setFormVisible(false)}
        onSave={handleSave}
        onDelete={async (d) => {
          await deleteDebt(d.id);
        }}
      />

      <PartialPaymentModal
        debt={partialTarget}
        onClose={() => setPartialTarget(null)}
        onConfirm={payPartialDebt}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  heroCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  countBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroAmount: {
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -1,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  metricBox: {
    flex: 1,
  },
  metricDivider: {
    width: 1,
    height: 32,
    marginHorizontal: 16,
  },
  metricLabel: {
    fontSize: 12,
    marginBottom: 3,
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '700',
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
  emptyCard: {
    alignItems: 'center',
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
  },
  emptyCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 14,
    marginTop: 20,
    width: '100%',
  },
  emptyCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
