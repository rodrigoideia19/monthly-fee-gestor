import type { DebtItem } from './debt';

export type BillingCycle = 'monthly' | 'annual';

export type AppLanguage = 'pt' | 'en';
export type ThemeMode = 'dark' | 'light';

export type SubscriptionCategory =
  | 'Subscrições Digitais'
  | 'Telecomunicações'
  | 'Ginásio & Saúde'
  | 'Transportes'
  | 'Casa & Contas'
  | 'Outros';

export type SubscriptionStatus =
  | 'Essencial'
  | 'Usado frequentemente'
  | 'A cancelar';

export interface Subscription {
  id: string;
  name: string;
  /** Valor em euros (€) correspondente ao ciclo selecionado */
  amount: number;
  billingCycle: BillingCycle;
  /** Dia de débito (1 a 31) */
  billingDay: number;
  /** Mês de débito (1 a 12), utilizado para subscrições anuais */
  billingMonth?: number;
  category: SubscriptionCategory;
  paymentMethod: string;
  status: SubscriptionStatus;
  notes?: string;
  /** Identificador de serviço predefinido (ex: "spotify", "netflix", "solinca") */
  presetId?: string;
  /** Imagem personalizada (data URI base64 otimizada) */
  customImage?: string;
  /** Períodos marcados como pagos (YYYY-MM para mensais, YYYY para anuais) */
  paidPeriods: string[];
  createdAt: string;
  updatedAt: string;
}

export type SubscriptionInput = Omit<
  Subscription,
  'id' | 'paidPeriods' | 'createdAt' | 'updatedAt'
>;

export interface AppSettings {
  notificationsEnabled: boolean;
  /** Hora local para os lembretes (0 a 23), por defeito 9 (09:00) */
  reminderHour: number;
  /** Quantos dias antes da data de pagamento começar a avisar (0 = próprio dia) */
  reminderDaysBefore: number;
  /** Quantas notificações enviar por cada ciclo de pagamento (1 a 3) */
  reminderRepeatCount: number;
  /** Idioma da aplicação: Português (PT) ou Inglês (EN) */
  language: AppLanguage;
  /** Tema visual: Modo noite ('dark') ou Modo dia ('light') */
  themeMode: ThemeMode;
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  appName: string;
  settings: AppSettings;
  subscriptions: Subscription[];
  debts?: DebtItem[];
}

export const CATEGORIES: SubscriptionCategory[] = [
  'Casa & Contas',
  'Subscrições Digitais',
  'Telecomunicações',
  'Ginásio & Saúde',
  'Transportes',
  'Outros',
];

export const STATUSES: SubscriptionStatus[] = [
  'Essencial',
  'Usado frequentemente',
  'A cancelar',
];

export const PAYMENT_METHOD_PRESETS: string[] = [
  'Cartão principal',
  'MB WAY',
  'Débito direto',
  'PayPal',
];

export const MONTH_NAMES_PT: string[] = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const MONTH_SHORT_PT: string[] = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export const MONTH_NAMES_EN: string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTH_SHORT_EN: string[] = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
