import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppSettings, Subscription } from '../types/subscription';

const SUBSCRIPTIONS_KEY = '@mensalidades:subscriptions:v1';
const SETTINGS_KEY = '@mensalidades:settings:v1';

export const DEFAULT_SETTINGS: AppSettings = {
  notificationsEnabled: true,
  reminderHour: 9,
  reminderDaysBefore: 2,
  reminderRepeatCount: 1,
  language: 'pt',
  themeMode: 'dark',
};

export async function loadSubscriptions(): Promise<Subscription[]> {
  try {
    const raw = await AsyncStorage.getItem(SUBSCRIPTIONS_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Subscription[]) : [];
  } catch (error) {
    console.warn('[storage] Erro ao carregar mensalidades:', error);
    return [];
  }
}

export async function saveSubscriptions(
  subscriptions: Subscription[],
): Promise<void> {
  await AsyncStorage.setItem(SUBSCRIPTIONS_KEY, JSON.stringify(subscriptions));
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean'
          ? parsed.notificationsEnabled
          : DEFAULT_SETTINGS.notificationsEnabled,
      reminderHour:
        typeof parsed.reminderHour === 'number' &&
        parsed.reminderHour >= 0 &&
        parsed.reminderHour <= 23
          ? parsed.reminderHour
          : DEFAULT_SETTINGS.reminderHour,
      reminderDaysBefore:
        typeof parsed.reminderDaysBefore === 'number' &&
        parsed.reminderDaysBefore >= 0 &&
        parsed.reminderDaysBefore <= 14
          ? Math.floor(parsed.reminderDaysBefore)
          : DEFAULT_SETTINGS.reminderDaysBefore,
      reminderRepeatCount:
        typeof parsed.reminderRepeatCount === 'number' &&
        parsed.reminderRepeatCount >= 1 &&
        parsed.reminderRepeatCount <= 3
          ? Math.floor(parsed.reminderRepeatCount)
          : DEFAULT_SETTINGS.reminderRepeatCount,
      language:
        parsed.language === 'en' || parsed.language === 'pt'
          ? parsed.language
          : DEFAULT_SETTINGS.language,
      themeMode:
        parsed.themeMode === 'light' || parsed.themeMode === 'dark'
          ? parsed.themeMode
          : DEFAULT_SETTINGS.themeMode,
    };
  } catch (error) {
    console.warn('[storage] Erro ao carregar definições:', error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function generateId(): string {
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Gera exemplos realistas para Portugal (PT-PT) com datas próximas para testar facilmente o destaque de 3 dias.
 */
export function createSampleSubscriptions(
  referenceDate: Date = new Date(),
): Subscription[] {
  const nowIso = referenceDate.toISOString();
  const plusDays = (offset: number): Date =>
    new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() + offset,
    );

  const d1 = plusDays(2);
  const d2 = plusDays(1);
  const d3 = plusDays(8);
  const d4 = plusDays(14);
  const d5 = plusDays(21);

  return [
    {
      id: generateId(),
      name: 'MEO Fibra + Telemóvel',
      presetId: 'meo',
      amount: 46.99,
      billingCycle: 'monthly',
      billingDay: d2.getDate(),
      category: 'Telecomunicações',
      paymentMethod: 'Débito direto',
      status: 'Essencial',
      notes: 'Fidelização até outubro. Inclui 200GB móveis.',
      paidPeriods: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId(),
      name: 'Spotify Premium',
      presetId: 'spotify',
      amount: 8.99,
      billingCycle: 'monthly',
      billingDay: d1.getDate(),
      category: 'Subscrições Digitais',
      paymentMethod: 'MB WAY',
      status: 'Usado frequentemente',
      notes: 'Plano Individual.',
      paidPeriods: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId(),
      name: 'Ginásio Solinca',
      presetId: 'solinca',
      amount: 39.9,
      billingCycle: 'monthly',
      billingDay: d3.getDate(),
      category: 'Ginásio & Saúde',
      paymentMethod: 'Débito direto',
      status: 'Essencial',
      notes: 'Acesso horário livre.',
      paidPeriods: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId(),
      name: 'Passe Navegante Metropolitano',
      presetId: 'navegante',
      amount: 40.0,
      billingCycle: 'monthly',
      billingDay: d4.getDate(),
      category: 'Transportes',
      paymentMethod: 'Cartão principal',
      status: 'Essencial',
      notes: 'Carregamento mensal via app.',
      paidPeriods: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId(),
      name: 'Amazon Prime',
      presetId: 'amazon-prime',
      amount: 49.9,
      billingCycle: 'annual',
      billingDay: d5.getDate(),
      billingMonth: d5.getMonth() + 1,
      category: 'Subscrições Digitais',
      paymentMethod: 'PayPal',
      status: 'A cancelar',
      notes: 'Rever antes da renovação anual.',
      paidPeriods: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}
