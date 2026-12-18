import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DebtItem } from '../types/debt';

const DEBTS_KEY = '@mensalidades:debts:v1';

export async function loadDebts(): Promise<DebtItem[]> {
  try {
    const raw = await AsyncStorage.getItem(DEBTS_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DebtItem[]) : [];
  } catch (error) {
    console.warn('[debtStorage] Erro ao carregar dívidas:', error);
    return [];
  }
}

export async function saveDebts(debts: DebtItem[]): Promise<void> {
  await AsyncStorage.setItem(DEBTS_KEY, JSON.stringify(debts));
}

export function generateDebtId(): string {
  return `debt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
