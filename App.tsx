import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  SubscriptionsProvider,
  useSubscriptions,
} from './src/context/SubscriptionsContext';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { DebtsScreen } from './src/screens/DebtsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SubscriptionFormModal } from './src/screens/SubscriptionFormModal';
import type { Subscription, SubscriptionInput } from './src/types/subscription';

type ActiveTab = 'home' | 'debts' | 'settings';

const MainShell: React.FC = () => {
  const {
    colors,
    isDark,
    t,
    debtTotals,
    addSubscription,
    updateSubscription,
    deleteSubscription,
  } = useSubscriptions();

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [formVisible, setFormVisible] = useState(false);
  const [editingSubscription, setEditingSubscription] =
    useState<Subscription | null>(null);

  const openAddForm = () => {
    setEditingSubscription(null);
    setFormVisible(true);
  };

  const openEditForm = (subscription: Subscription) => {
    setEditingSubscription(subscription);
    setFormVisible(true);
  };

  const handleSave = async (input: SubscriptionInput, editingId?: string) => {
    if (editingId) {
      await updateSubscription(editingId, input);
    } else {
      await addSubscription(input);
    }
  };

  const handleDelete = async (subscription: Subscription) => {
    await deleteSubscription(subscription.id);
  };

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.content}>
        {activeTab === 'home' ? (
          <DashboardScreen onAddNew={openAddForm} onEdit={openEditForm} />
        ) : activeTab === 'debts' ? (
          <DebtsScreen />
        ) : (
          <SettingsScreen />
        )}
      </View>

      {/* Barra de navegação inferior limpa e simétrica: Início | Dívidas | Definições */}
      <SafeAreaView
        edges={['bottom']}
        style={[
          styles.tabBarSafe,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.borderSubtle,
          },
        ]}
      >
        <View style={styles.tabBar}>
          <Pressable
            onPress={() => setActiveTab('home')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'home' }}
          >
            <Ionicons
              name={activeTab === 'home' ? 'home' : 'home-outline'}
              size={22}
              color={activeTab === 'home' ? colors.primary : colors.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color:
                    activeTab === 'home' ? colors.primary : colors.textMuted,
                },
              ]}
            >
              {t.tabHome}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('debts')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'debts' }}
          >
            <View style={styles.tabIconWrap}>
              <Ionicons
                name={activeTab === 'debts' ? 'wallet' : 'wallet-outline'}
                size={22}
                color={
                  activeTab === 'debts' ? colors.primary : colors.textMuted
                }
              />
              {debtTotals.pendingCount > 0 && (
                <View
                  style={[styles.tabBadge, { backgroundColor: colors.primary }]}
                >
                  <Text style={styles.tabBadgeText}>
                    {debtTotals.pendingCount > 9
                      ? '9+'
                      : debtTotals.pendingCount}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                styles.tabLabel,
                {
                  color:
                    activeTab === 'debts' ? colors.primary : colors.textMuted,
                },
              ]}
            >
              {t.tabDebts}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('settings')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'settings' }}
          >
            <Ionicons
              name={activeTab === 'settings' ? 'settings' : 'settings-outline'}
              size={22}
              color={
                activeTab === 'settings' ? colors.primary : colors.textMuted
              }
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color:
                    activeTab === 'settings'
                      ? colors.primary
                      : colors.textMuted,
                },
              ]}
            >
              {t.tabSettings}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <SubscriptionFormModal
        visible={formVisible}
        editingSubscription={editingSubscription}
        onClose={() => setFormVisible(false)}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <SubscriptionsProvider>
        <MainShell />
      </SubscriptionsProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  tabBarSafe: {
    borderTopWidth: 1,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingBottom: 8,
    paddingHorizontal: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  tabIconWrap: {
    position: 'relative',
  },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
