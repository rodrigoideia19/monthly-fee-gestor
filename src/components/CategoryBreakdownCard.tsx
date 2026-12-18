import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSubscriptions } from '../context/SubscriptionsContext';
import { CATEGORY_META } from '../theme/colors';
import {
  CATEGORIES,
  type Subscription,
  type SubscriptionCategory,
} from '../types/subscription';
import { formatEuro, getMonthlyEquivalent } from '../utils/currency';

interface CategoryBreakdownCardProps {
  subscriptions: Subscription[];
  monthlyTotal: number;
}

export const CategoryBreakdownCard: React.FC<CategoryBreakdownCardProps> = ({
  subscriptions,
  monthlyTotal,
}) => {
  const { colors, t } = useSubscriptions();

  const items = useMemo(() => {
    const map = new Map<SubscriptionCategory, number>();
    for (const cat of CATEGORIES) {
      map.set(cat, 0);
    }
    for (const sub of subscriptions) {
      map.set(sub.category, (map.get(sub.category) ?? 0) + getMonthlyEquivalent(sub));
    }
    return CATEGORIES.map((cat) => ({
      category: cat,
      amount: map.get(cat) ?? 0,
    }))
      .filter((entry) => entry.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [subscriptions]);

  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
        {t.spendingByCategory}
      </Text>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {items.map((item, idx) => {
          const meta = CATEGORY_META[item.category];
          const ratio =
            monthlyTotal > 0 ? Math.min(1, item.amount / monthlyTotal) : 0;
          const pct = Math.round(ratio * 100);

          return (
            <React.Fragment key={item.category}>
              {idx > 0 && (
                <View
                  style={[
                    styles.divider,
                    { backgroundColor: colors.borderSubtle },
                  ]}
                />
              )}
              <View style={styles.row}>
                <View style={styles.rowTop}>
                  <View style={styles.catLeft}>
                    <View
                      style={[styles.catIcon, { backgroundColor: meta.bg }]}
                    >
                      <Ionicons
                        name={meta.icon}
                        size={16}
                        color={meta.color}
                      />
                    </View>
                    <Text
                      style={[styles.catName, { color: colors.textPrimary }]}
                    >
                      {t.categories[item.category]}
                    </Text>
                  </View>

                  <View style={styles.catRight}>
                    <Text
                      style={[styles.catValue, { color: colors.textPrimary }]}
                    >
                      {formatEuro(item.amount)}
                    </Text>
                    <Text
                      style={[styles.catPct, { color: colors.textMuted }]}
                    >
                      {pct}%
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.barTrack,
                    { backgroundColor: colors.surfaceElevated },
                  ]}
                >
                  <View
                    style={[
                      styles.barFill,
                      {
                        backgroundColor: meta.color,
                        width: `${Math.max(4, pct)}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
    marginLeft: 2,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    marginHorizontal: 15,
  },
  row: {
    paddingHorizontal: 15,
    paddingVertical: 12,
    gap: 8,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  catIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  catValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  catPct: {
    fontSize: 11,
    fontWeight: '600',
  },
  barTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
});
