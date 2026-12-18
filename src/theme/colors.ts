import type { Ionicons } from '@expo/vector-icons';
import type {
  SubscriptionCategory,
  SubscriptionStatus,
  ThemeMode,
} from '../types/subscription';

export type IoniconName = keyof typeof Ionicons.glyphMap;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfacePressed: string;
  border: string;
  borderSubtle: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  primary: string;
  primarySoft: string;
  primaryBorder: string;

  success: string;
  successSoft: string;
  successBorder: string;
  successText: string;

  warning: string;
  warningSoft: string;
  warningBorder: string;
  warningCardBg: string;
  warningText: string;

  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  dangerCardBg: string;
  dangerText: string;

  info: string;
  infoSoft: string;
  infoText: string;
}

export const DARK_COLORS: ThemeColors = {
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
  successText: '#6EE7B7',

  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  warningBorder: 'rgba(245, 158, 11, 0.55)',
  warningCardBg: '#1D1811',
  warningText: '#FDE68A',

  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.17)',
  dangerBorder: 'rgba(239, 68, 68, 0.58)',
  dangerCardBg: '#221215',
  dangerText: '#FCA5A5',

  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.15)',
  infoText: '#BAE6FD',
};

export const LIGHT_COLORS: ThemeColors = {
  background: '#F3F5F9',
  surface: '#FFFFFF',
  surfaceElevated: '#EEF2F7',
  surfacePressed: '#E2E8F0',
  border: '#DCE3EE',
  borderSubtle: '#E8EDF5',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',

  primary: '#4F46E5',
  primarySoft: 'rgba(79, 70, 229, 0.10)',
  primaryBorder: 'rgba(79, 70, 229, 0.35)',

  success: '#059669',
  successSoft: 'rgba(5, 150, 105, 0.12)',
  successBorder: 'rgba(5, 150, 105, 0.35)',
  successText: '#047857',

  warning: '#D97706',
  warningSoft: 'rgba(217, 119, 6, 0.12)',
  warningBorder: 'rgba(217, 119, 6, 0.50)',
  warningCardBg: '#FFFBEB',
  warningText: '#B45309',

  danger: '#DC2626',
  dangerSoft: 'rgba(220, 38, 38, 0.11)',
  dangerBorder: 'rgba(220, 38, 38, 0.50)',
  dangerCardBg: '#FEF2F2',
  dangerText: '#B91C1C',

  info: '#0284C7',
  infoSoft: 'rgba(2, 132, 199, 0.10)',
  infoText: '#0369A1',
};

export function getThemeColors(mode: ThemeMode): ThemeColors {
  return mode === 'light' ? LIGHT_COLORS : DARK_COLORS;
}

export const COLORS = DARK_COLORS;

export const CATEGORY_META: Record<
  SubscriptionCategory,
  { icon: IoniconName; color: string; bg: string }
> = {
  'Subscrições Digitais': {
    icon: 'tv-outline',
    color: '#6366F1',
    bg: 'rgba(99, 102, 241, 0.15)',
  },
  Telecomunicações: {
    icon: 'wifi-outline',
    color: '#0EA5E9',
    bg: 'rgba(14, 165, 233, 0.15)',
  },
  'Ginásio & Saúde': {
    icon: 'fitness-outline',
    color: '#10B981',
    bg: 'rgba(16, 185, 129, 0.15)',
  },
  Transportes: {
    icon: 'car-outline',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.15)',
  },
  'Casa & Contas': {
    icon: 'home-outline',
    color: '#F97316',
    bg: 'rgba(249, 115, 22, 0.15)',
  },
  Outros: {
    icon: 'grid-outline',
    color: '#A855F7',
    bg: 'rgba(168, 85, 247, 0.15)',
  },
};

export const STATUS_META: Record<
  SubscriptionStatus,
  { color: string; bg: string; border: string; icon: IoniconName }
> = {
  Essencial: {
    color: '#10B981',
    bg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(16, 185, 129, 0.35)',
    icon: 'shield-checkmark-outline',
  },
  'Usado frequentemente': {
    color: '#3B82F6',
    bg: 'rgba(59, 130, 246, 0.14)',
    border: 'rgba(59, 130, 246, 0.35)',
    icon: 'sparkles-outline',
  },
  'A cancelar': {
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.38)',
    icon: 'alert-circle-outline',
  },
};
