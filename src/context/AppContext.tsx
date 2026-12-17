import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  Account,
  Category,
  DashboardData,
  RecurringRule,
  ThemeMode,
  Transaction,
} from '@/types';
import { AppTheme, DARK_THEME, LIGHT_THEME } from '@/theme';
import {
  getBiometricSetting,
  getDashboardData,
  getThemeSetting,
  listAccounts,
  listCategories,
  listRecurringRules,
  listTransactions,
  processDueRecurringRules,
  setBiometricSetting,
  setThemeSetting,
} from '@/db/database';
import { getCurrentMonth } from '@/utils/format';

interface AppContextValue {
  theme: AppTheme;
  toggleTheme: () => Promise<void>;
  biometricEnabled: boolean;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  isLocked: boolean;
  unlockApp: () => void;
  month: string;
  setMonth: (m: string) => void;
  accounts: Account[];
  categories: Category[];
  recurringRules: RecurringRule[];
  autoAppliedBills: string[];
  dismissAutoAppliedBills: () => void;
  dashboard: DashboardData | null;
  transactions: Transaction[];
  loading: boolean;
  refreshAll: (targetMonth?: string) => Promise<void>;
  quickAddVisible: boolean;
  editingTx: Transaction | null;
  openQuickAdd: (tx?: Transaction | null) => void;
  closeQuickAdd: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [biometricEnabled, setBiometricEnabledState] = useState<boolean>(false);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [month, setMonthState] = useState<string>(getCurrentMonth());
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [autoAppliedBills, setAutoAppliedBills] = useState<string[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [quickAddVisible, setQuickAddVisible] = useState<boolean>(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const biometricRef = useRef<boolean>(false);
  const bootDoneRef = useRef<boolean>(false);

  const refreshAll = useCallback(
    async (targetMonth?: string) => {
      const m = targetMonth ?? month;
      const [accs, cats, rules, dash, txs] = await Promise.all([
        listAccounts(),
        listCategories(),
        listRecurringRules(),
        getDashboardData(m),
        listTransactions({ month: m }),
      ]);
      setAccounts(accs);
      setCategories(cats);
      setRecurringRules(rules);
      setDashboard(dash);
      setTransactions(txs);
      setLoading(false);
    },
    [month]
  );

  // One-time startup: load theme, biometric lock, and process due recurring bills
  useEffect(() => {
    if (bootDoneRef.current) return;
    bootDoneRef.current = true;
    (async () => {
      const [savedTheme, bioEnabled, applied] = await Promise.all([
        getThemeSetting(),
        getBiometricSetting(),
        processDueRecurringRules(),
      ]);
      setThemeMode(savedTheme);
      setBiometricEnabledState(bioEnabled);
      biometricRef.current = bioEnabled;
      if (bioEnabled) {
        setIsLocked(true);
      }
      if (applied.length > 0) {
        setAutoAppliedBills(applied);
      }
      await refreshAll(month);
    })();
  }, [month, refreshAll]);

  // Refresh when month changes
  useEffect(() => {
    if (bootDoneRef.current) {
      refreshAll(month);
    }
  }, [month, refreshAll]);

  // Auto-lock when returning from background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (
        appStateRef.current === 'background' &&
        nextState === 'active' &&
        biometricRef.current
      ) {
        setIsLocked(true);
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, []);

  const setMonth = useCallback((m: string) => {
    setMonthState(m);
  }, []);

  const toggleTheme = useCallback(async () => {
    const next: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(next);
    await setThemeSetting(next);
  }, [themeMode]);

  const setBiometricEnabled = useCallback(async (enabled: boolean) => {
    setBiometricEnabledState(enabled);
    biometricRef.current = enabled;
    await setBiometricSetting(enabled);
  }, []);

  const unlockApp = useCallback(() => {
    setIsLocked(false);
  }, []);

  const dismissAutoAppliedBills = useCallback(() => {
    setAutoAppliedBills([]);
  }, []);

  const openQuickAdd = useCallback((tx?: Transaction | null) => {
    setEditingTx(tx ?? null);
    setQuickAddVisible(true);
  }, []);

  const closeQuickAdd = useCallback(() => {
    setQuickAddVisible(false);
    setEditingTx(null);
  }, []);

  const theme = themeMode === 'dark' ? DARK_THEME : LIGHT_THEME;

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        biometricEnabled,
        setBiometricEnabled,
        isLocked,
        unlockApp,
        month,
        setMonth,
        accounts,
        categories,
        recurringRules,
        autoAppliedBills,
        dismissAutoAppliedBills,
        dashboard,
        transactions,
        loading,
        refreshAll,
        quickAddVisible,
        editingTx,
        openQuickAdd,
        closeQuickAdd,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp 必須在 AppProvider 內使用');
  return ctx;
}
