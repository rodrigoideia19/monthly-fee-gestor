import type { Ionicons } from '@expo/vector-icons';
import type {
  SubscriptionCategory,
  SubscriptionStatus,
} from '../types/subscription';

export type IoniconName = keyof typeof Ionicons.glyphMap;

export const COLORS = {
  background: '#0B0F17',
  surface: '#131A26',
  surfaceElevated: '#1A2333',
  surfacePressed: '#222D40',
  border: '#253147',
  borderSubtle: '#1C2638',

  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',

  primary: '#6366F1',
  primarySoft: 'rgba(99, 102, 241, 0.16)',
  primaryBorder: 'rgba(99, 102, 241, 0.42)',

  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.15)',
  successBorder: 'rgba(16, 185, 129, 0.38)',

  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  warningBorder: 'rgba(245, 158, 11, 0.55)',
  warningCardBg: '#1D1811',

  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.15)',
  dangerBorder: 'rgba(239, 68, 68, 0.4)',

  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.15)',
} as const;

export const CATEGORY_META: Record<
  SubscriptionCategory,
  { icon: IoniconName; color: string; bg: string }
> = {
  'Subscrições Digitais': {
    icon: 'tv-outline',
    color: '#818CF8',
    bg: 'rgba(129, 140, 248, 0.16)',
  },
  Telecomunicações: {
    icon: 'wifi-outline',
    color: '#38BDF8',
    bg: 'rgba(56, 189, 248, 0.16)',
  },
  'Ginásio & Saúde': {
    icon: 'fitness-outline',
    color: '#34D399',
    bg: 'rgba(52, 211, 153, 0.16)',
  },
  Transportes: {
    icon: 'car-outline',
    color: '#FBBF24',
    bg: 'rgba(251, 191, 36, 0.16)',
  },
  Outros: {
    icon: 'grid-outline',
    color: '#C084FC',
    bg: 'rgba(192, 132, 252, 0.16)',
  },
};

export const STATUS_META: Record<
  SubscriptionStatus,
  { color: string; bg: string; border: string; icon: IoniconName }
> = {
  Essencial: {
    color: '#34D399',
    bg: 'rgba(52, 211, 153, 0.14)',
    border: 'rgba(52, 211, 153, 0.35)',
    icon: 'shield-checkmark-outline',
  },
  'Usado frequentemente': {
    color: '#60A5FA',
    bg: 'rgba(96, 165, 250, 0.14)',
    border: 'rgba(96, 165, 250, 0.35)',
    icon: 'sparkles-outline',
  },
  'A cancelar': {
    color: '#F87171',
    bg: 'rgba(248, 113, 113, 0.14)',
    border: 'rgba(248, 113, 113, 0.38)',
    icon: 'alert-circle-outline',
  },
};
