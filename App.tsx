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
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SubscriptionFormModal } from './src/screens/SubscriptionFormModal';
import { COLORS } from './src/theme/colors';
import type { Subscription, SubscriptionInput } from './src/types/subscription';

type ActiveTab = 'dashboard' | 'settings';

const MainShell: React.FC = () => {
  const { addSubscription, updateSubscription, deleteSubscription } =
    useSubscriptions();

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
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
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="light" />

      <View style={styles.content}>
        {activeTab === 'dashboard' ? (
          <DashboardScreen onAddNew={openAddForm} onEdit={openEditForm} />
        ) : (
          <SettingsScreen />
        )}
      </View>

      {/* Barra de navegação inferior */}
      <SafeAreaView edges={['bottom']} style={styles.tabBarSafe}>
        <View style={styles.tabBar}>
          <Pressable
            onPress={() => setActiveTab('dashboard')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'dashboard' }}
          >
            <Ionicons
              name={activeTab === 'dashboard' ? 'grid' : 'grid-outline'}
              size={22}
              color={
                activeTab === 'dashboard' ? COLORS.primary : COLORS.textMuted
              }
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'dashboard' && styles.tabLabelActive,
              ]}
            >
              Resumo
            </Text>
          </Pressable>

          <Pressable
            onPress={openAddForm}
            style={({ pressed }) => [
              styles.centerAddBtn,
              pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Adicionar nova mensalidade"
          >
            <Ionicons name="add" size={26} color="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('settings')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'settings' }}
          >
            <Ionicons
              name={
                activeTab === 'settings' ? 'settings' : 'settings-outline'
              }
              size={22}
              color={
                activeTab === 'settings' ? COLORS.primary : COLORS.textMuted
              }
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'settings' && styles.tabLabelActive,
              ]}
            >
              Definições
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
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
  tabBarSafe: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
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
  tabLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: COLORS.primary,
  },
  centerAddBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
});
