export type AccountType = 'cash' | 'bank' | 'credit' | 'ewallet';
export type CategoryType = 'expense' | 'income';
export type TransactionType = 'expense' | 'income' | 'transfer';
export type ThemeMode = 'dark' | 'light';

export interface Account {
  id: number;
  name: string;
  type: AccountType;
  initial_balance: number;
  balance: number;
  color: string;
  icon: string;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export interface Transaction {
  id: number;
  type: TransactionType;
  amount: number;
  date: string; // YYYY-MM-DD
  account_id: number;
  to_account_id: number | null;
  category_id: number | null;
  note: string;
  created_at: string;
  account_name?: string;
  account_icon?: string;
  to_account_name?: string;
  to_account_icon?: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
}

export interface Budget {
  id: number;
  month: string; // YYYY-MM
  category_id: number; // 0 = 當月總預算
  amount: number;
  spent: number;
  percent: number;
  remaining: number;
  status: 'ok' | 'warning' | 'over';
  category_name: string;
  category_icon: string;
  category_color: string;
}

export interface CategoryExpenseStat {
  category_id: number;
  name: string;
  icon: string;
  color: string;
  total: number;
}

export interface MonthlyTrendPoint {
  month: string; // YYYY-MM
  income: number;
  expense: number;
}

export interface DashboardData {
  month: string;
  income: number;
  expense: number;
  net: number;
  netWorth: number;
  txCount: number;
  expenseByCategory: CategoryExpenseStat[];
  monthlyTrend: MonthlyTrendPoint[];
  budgets: Budget[];
  budgetAlerts: Budget[];
  recentTransactions: Transaction[];
}

export interface RecurringRule {
  id: number;
  name: string;
  type: CategoryType;
  amount: number;
  day_of_month: number; // 1-28
  account_id: number;
  category_id: number | null;
  note: string;
  is_active: number; // 1 or 0
  last_applied_month: string | null; // YYYY-MM
  created_at: string;
  account_name?: string;
  account_icon?: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
}

export interface BackupPayload {
  version: number;
  exported_at: string;
  accounts: Omit<Account, 'balance'>[];
  categories: Category[];
  transactions: Pick<
    Transaction,
    'id' | 'type' | 'amount' | 'date' | 'account_id' | 'to_account_id' | 'category_id' | 'note' | 'created_at'
  >[];
  budgets: Pick<Budget, 'id' | 'month' | 'category_id' | 'amount'>[];
  recurring_rules?: Pick<
    RecurringRule,
    'id' | 'name' | 'type' | 'amount' | 'day_of_month' | 'account_id' | 'category_id' | 'note' | 'is_active' | 'last_applied_month' | 'created_at'
  >[];
}
