import { ThemeMode } from '@/types';

export interface AppTheme {
  mode: ThemeMode;
  bg: string;
  bgElevated: string;
  card: string;
  cardBorder: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primarySoft: string;
  accent: string;
  income: string;
  incomeSoft: string;
  expense: string;
  expenseSoft: string;
  transfer: string;
  transferSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  tabBarBg: string;
  heroGradient: readonly [string, string, string];
  fabGradient: readonly [string, string];
  inputBg: string;
  divider: string;
}

export const DARK_THEME: AppTheme = {
  mode: 'dark',
  bg: '#090D1A',
  bgElevated: '#11182B',
  card: '#141D33',
  cardBorder: 'rgba(148, 163, 184, 0.16)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textSubtle: '#64748B',
  primary: '#6366F1',
  primarySoft: 'rgba(99, 102, 241, 0.18)',
  accent: '#EC4899',
  income: '#10B981',
  incomeSoft: 'rgba(16, 185, 129, 0.16)',
  expense: '#F43F5E',
  expenseSoft: 'rgba(244, 63, 94, 0.16)',
  transfer: '#38BDF8',
  transferSoft: 'rgba(56, 189, 248, 0.16)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.18)',
  tabBarBg: 'rgba(17, 24, 43, 0.94)',
  heroGradient: ['#4F46E5', '#7C3AED', '#EC4899'] as const,
  fabGradient: ['#6366F1', '#EC4899'] as const,
  inputBg: '#0E1526',
  divider: 'rgba(148, 163, 184, 0.12)',
};

export const LIGHT_THEME: AppTheme = {
  mode: 'light',
  bg: '#F3F6FC',
  bgElevated: '#FFFFFF',
  card: '#FFFFFF',
  cardBorder: 'rgba(15, 23, 42, 0.08)',
  text: '#0F172A',
  textMuted: '#475569',
  textSubtle: '#94A3B8',
  primary: '#4F46E5',
  primarySoft: 'rgba(79, 70, 229, 0.12)',
  accent: '#DB2777',
  income: '#059669',
  incomeSoft: 'rgba(5, 150, 105, 0.12)',
  expense: '#E11D48',
  expenseSoft: 'rgba(225, 29, 72, 0.12)',
  transfer: '#0284C7',
  transferSoft: 'rgba(2, 132, 199, 0.12)',
  warning: '#D97706',
  warningSoft: 'rgba(217, 119, 6, 0.12)',
  danger: '#DC2626',
  dangerSoft: 'rgba(220, 38, 38, 0.12)',
  tabBarBg: 'rgba(255, 255, 255, 0.95)',
  heroGradient: ['#4338CA', '#7C3AED', '#DB2777'] as const,
  fabGradient: ['#4F46E5', '#DB2777'] as const,
  inputBg: '#F1F5F9',
  divider: 'rgba(15, 23, 42, 0.08)',
};

export const ACCOUNT_TYPE_META = {
  cash: { label: '現金', defaultIcon: '💵', gradient: ['#F59E0B', '#D97706'] as const },
  bank: { label: '銀行帳戶', defaultIcon: '🏦', gradient: ['#2563EB', '#4F46E5'] as const },
  credit: { label: '信用卡', defaultIcon: '💳', gradient: ['#E11D48', '#9333EA'] as const },
  ewallet: { label: '電子支付', defaultIcon: '📱', gradient: ['#10B981', '#0D9488'] as const },
};

export const COLOR_PALETTE = [
  '#F97316',
  '#EF4444',
  '#EC4899',
  '#A855F7',
  '#6366F1',
  '#3B82F6',
  '#06B6D4',
  '#14B8A6',
  '#10B981',
  '#84CC16',
  '#F59E0B',
  '#64748B',
];

export const EMOJI_PRESETS = [
  '🍜', '☕', '🍱', '🚇', '⛽', '🛒', '👕', '🏠', '💡', '🎮', '🎬', '🏥',
  '📚', '✈️', '🎁', '🐶', '💼', '📈', '💰', '💵', '🏦', '💳', '📱', '📦',
];
