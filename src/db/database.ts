import * as SQLite from 'expo-sqlite';
import {
  Account,
  AccountType,
  BackupPayload,
  Budget,
  Category,
  CategoryExpenseStat,
  CategoryType,
  DashboardData,
  MonthlyTrendPoint,
  RecurringRule,
  ThemeMode,
  Transaction,
  TransactionType,
} from '@/types';
import { getCurrentMonth, shiftMonth } from '@/utils/format';

const DEFAULT_CATEGORIES: [string, CategoryType, string, string][] = [
  ['餐飲美食', 'expense', '🍜', '#F97316'],
  ['咖啡飲料', 'expense', '☕', '#EA580C'],
  ['交通通勤', 'expense', '🚇', '#3B82F6'],
  ['日常購物', 'expense', '🛒', '#EC4899'],
  ['居住水電', 'expense', '🏠', '#8B5CF6'],
  ['休閒娛樂', 'expense', '🎮', '#14B8A6'],
  ['醫療保健', 'expense', '🏥', '#EF4444'],
  ['學習進修', 'expense', '📚', '#6366F1'],
  ['其他支出', 'expense', '📦', '#64748B'],
  ['薪資收入', 'income', '💼', '#10B981'],
  ['獎金紅利', 'income', '🎁', '#22C55E'],
  ['投資理財', 'income', '📈', '#06B6D4'],
  ['其他收入', 'income', '💰', '#84CC16'],
];

const DEFAULT_ACCOUNTS: [string, AccountType, number, string, string][] = [
  ['現金錢包', 'cash', 5000, '#F59E0B', '💵'],
  ['銀行帳戶', 'bank', 50000, '#2563EB', '🏦'],
  ['信用卡', 'credit', 0, '#E11D48', '💳'],
  ['電子支付', 'ewallet', 2000, '#10B981', '📱'],
];

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('money_tracker_pro.db');
      await db.execAsync(`
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS accounts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('cash','bank','credit','ewallet')),
          initial_balance REAL NOT NULL DEFAULT 0,
          color TEXT NOT NULL DEFAULT '#2563EB',
          icon TEXT NOT NULL DEFAULT '💳',
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('expense','income')),
          icon TEXT NOT NULL DEFAULT '📌',
          color TEXT NOT NULL DEFAULT '#64748B'
        );
        CREATE TABLE IF NOT EXISTS transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT NOT NULL CHECK (type IN ('expense','income','transfer')),
          amount REAL NOT NULL CHECK (amount > 0),
          date TEXT NOT NULL,
          account_id INTEGER NOT NULL,
          to_account_id INTEGER NULL,
          category_id INTEGER NULL,
          note TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
          FOREIGN KEY (to_account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
          FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
        );
        CREATE TABLE IF NOT EXISTS budgets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          month TEXT NOT NULL,
          category_id INTEGER NOT NULL DEFAULT 0,
          amount REAL NOT NULL CHECK (amount >= 0),
          UNIQUE(month, category_id)
        );
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS recurring_rules (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('expense','income')),
          amount REAL NOT NULL CHECK (amount > 0),
          day_of_month INTEGER NOT NULL CHECK (day_of_month >= 1 AND day_of_month <= 28),
          account_id INTEGER NOT NULL,
          category_id INTEGER NULL,
          note TEXT NOT NULL DEFAULT '',
          is_active INTEGER NOT NULL DEFAULT 1,
          last_applied_month TEXT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
          FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
        );
        CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date);
        CREATE INDEX IF NOT EXISTS idx_tx_type ON transactions(type);
        CREATE INDEX IF NOT EXISTS idx_budgets_month ON budgets(month);
      `);

      const catCount = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM categories');
      if (!catCount || catCount.cnt === 0) {
        for (const [name, type, icon, color] of DEFAULT_CATEGORIES) {
          await db.runAsync(
            'INSERT INTO categories (name, type, icon, color) VALUES (?, ?, ?, ?)',
            name,
            type,
            icon,
            color
          );
        }
      }

      const accCount = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM accounts');
      if (!accCount || accCount.cnt === 0) {
        const now = new Date().toISOString();
        for (const [name, type, initial, color, icon] of DEFAULT_ACCOUNTS) {
          await db.runAsync(
            'INSERT INTO accounts (name, type, initial_balance, color, icon, created_at) VALUES (?, ?, ?, ?, ?, ?)',
            name,
            type,
            initial,
            color,
            icon,
            now
          );
        }
      }
      return db;
    })();
  }
  return dbPromise;
}

export async function getThemeSetting(): Promise<ThemeMode> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', 'theme');
  return row?.value === 'light' ? 'light' : 'dark';
}

export async function setThemeSetting(mode: ThemeMode): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    'theme',
    mode
  );
}

export async function getBiometricSetting(): Promise<boolean> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    'biometric_lock'
  );
  return row?.value === '1';
}

export async function setBiometricSetting(enabled: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    'biometric_lock',
    enabled ? '1' : '0'
  );
}

// ---------- Recurring Bills ----------

export async function listRecurringRules(): Promise<RecurringRule[]> {
  const db = await getDb();
  return db.getAllAsync<RecurringRule>(`
    SELECT
      r.*,
      a.name AS account_name,
      a.icon AS account_icon,
      c.name AS category_name,
      c.icon AS category_icon,
      c.color AS category_color
    FROM recurring_rules r
    LEFT JOIN accounts a ON a.id = r.account_id
    LEFT JOIN categories c ON c.id = r.category_id
    ORDER BY r.is_active DESC, r.day_of_month ASC, r.id ASC
  `);
}

export async function saveRecurringRule(input: {
  id?: number;
  name: string;
  type: CategoryType;
  amount: number;
  day_of_month: number;
  account_id: number;
  category_id: number | null;
  note: string;
  is_active?: number;
}): Promise<void> {
  const db = await getDb();
  if (!input.name.trim()) throw new Error('固定帳單名稱不可為空');
  if (!(input.amount > 0)) throw new Error('金額必須大於 0');
  const day = Math.min(28, Math.max(1, Math.round(input.day_of_month)));
  if (input.id) {
    await db.runAsync(
      `UPDATE recurring_rules
       SET name = ?, type = ?, amount = ?, day_of_month = ?, account_id = ?, category_id = ?, note = ?, is_active = ?
       WHERE id = ?`,
      input.name.trim(),
      input.type,
      input.amount,
      day,
      input.account_id,
      input.category_id,
      input.note.trim(),
      input.is_active ?? 1,
      input.id
    );
  } else {
    await db.runAsync(
      `INSERT INTO recurring_rules (name, type, amount, day_of_month, account_id, category_id, note, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      input.name.trim(),
      input.type,
      input.amount,
      day,
      input.account_id,
      input.category_id,
      input.note.trim(),
      new Date().toISOString()
    );
  }
}

export async function toggleRecurringRule(id: number, active: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE recurring_rules SET is_active = ? WHERE id = ?', active ? 1 : 0, id);
}

export async function deleteRecurringRule(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM recurring_rules WHERE id = ?', id);
}

/** 檢查所有已到期但本月尚未入帳的固定帳單並自動記帳 */
export async function processDueRecurringRules(): Promise<string[]> {
  const db = await getDb();
  const now = new Date();
  const currentMonth = getCurrentMonth();
  const todayDay = now.getDate();

  const dueRules = await db.getAllAsync<RecurringRule>(
    `SELECT * FROM recurring_rules
     WHERE is_active = 1
       AND day_of_month <= ?
       AND (last_applied_month IS NULL OR last_applied_month < ?)`,
    todayDay,
    currentMonth
  );

  const appliedNames: string[] = [];
  for (const r of dueRules) {
    const txDate = `${currentMonth}-${String(r.day_of_month).padStart(2, '0')}`;
    const noteText = r.note ? `[固定帳單] ${r.name} · ${r.note}` : `[固定帳單] ${r.name}`;
    await db.runAsync(
      `INSERT INTO transactions (type, amount, date, account_id, to_account_id, category_id, note, created_at)
       VALUES (?, ?, ?, ?, NULL, ?, ?, ?)`,
      r.type,
      r.amount,
      txDate,
      r.account_id,
      r.category_id,
      noteText,
      new Date().toISOString()
    );
    await db.runAsync('UPDATE recurring_rules SET last_applied_month = ? WHERE id = ?', currentMonth, r.id);
    appliedNames.push(r.name);
  }
  return appliedNames;
}

/** 手動立即執行單筆固定帳單於本月入帳 */
export async function applyRecurringRuleNow(ruleId: number): Promise<void> {
  const db = await getDb();
  const r = await db.getFirstAsync<RecurringRule>('SELECT * FROM recurring_rules WHERE id = ?', ruleId);
  if (!r) throw new Error('找不到指定的固定帳單');
  const currentMonth = getCurrentMonth();
  const txDate = `${currentMonth}-${String(r.day_of_month).padStart(2, '0')}`;
  const noteText = r.note ? `[固定帳單] ${r.name} · ${r.note}` : `[固定帳單] ${r.name}`;
  await db.runAsync(
    `INSERT INTO transactions (type, amount, date, account_id, to_account_id, category_id, note, created_at)
     VALUES (?, ?, ?, ?, NULL, ?, ?, ?)`,
    r.type,
    r.amount,
    txDate,
    r.account_id,
    r.category_id,
    noteText,
    new Date().toISOString()
  );
  await db.runAsync('UPDATE recurring_rules SET last_applied_month = ? WHERE id = ?', currentMonth, r.id);
}

// ---------- Accounts ----------

export async function listAccounts(): Promise<Account[]> {
  const db = await getDb();
  return db.getAllAsync<Account>(`
    SELECT
      a.*,
      ROUND(
        a.initial_balance
        + COALESCE((SELECT SUM(amount) FROM transactions WHERE type = 'income' AND account_id = a.id), 0)
        - COALESCE((SELECT SUM(amount) FROM transactions WHERE type = 'expense' AND account_id = a.id), 0)
        + COALESCE((SELECT SUM(amount) FROM transactions WHERE type = 'transfer' AND to_account_id = a.id), 0)
        - COALESCE((SELECT SUM(amount) FROM transactions WHERE type = 'transfer' AND account_id = a.id), 0),
        2
      ) AS balance
    FROM accounts a
    ORDER BY a.id ASC
  `);
}

export async function createAccount(input: {
  name: string;
  type: AccountType;
  initial_balance: number;
  color: string;
  icon: string;
}): Promise<void> {
  const db = await getDb();
  if (!input.name.trim()) throw new Error('帳戶名稱不可為空');
  await db.runAsync(
    'INSERT INTO accounts (name, type, initial_balance, color, icon, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    input.name.trim(),
    input.type,
    input.initial_balance,
    input.color,
    input.icon,
    new Date().toISOString()
  );
}

export async function updateAccount(
  id: number,
  input: { name: string; type: AccountType; initial_balance: number; color: string; icon: string }
): Promise<void> {
  const db = await getDb();
  if (!input.name.trim()) throw new Error('帳戶名稱不可為空');
  await db.runAsync(
    'UPDATE accounts SET name = ?, type = ?, initial_balance = ?, color = ?, icon = ? WHERE id = ?',
    input.name.trim(),
    input.type,
    input.initial_balance,
    input.color,
    input.icon,
    id
  );
}

export async function deleteAccount(id: number): Promise<void> {
  const db = await getDb();
  const used = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) AS cnt FROM transactions WHERE account_id = ? OR to_account_id = ?',
    id,
    id
  );
  if (used && used.cnt > 0) {
    throw new Error(`此帳戶仍有 ${used.cnt} 筆交易紀錄，請先刪除或調整相關交易`);
  }
  await db.runAsync('DELETE FROM accounts WHERE id = ?', id);
}

// ---------- Categories ----------

export async function listCategories(type?: CategoryType): Promise<Category[]> {
  const db = await getDb();
  if (type) {
    return db.getAllAsync<Category>('SELECT * FROM categories WHERE type = ? ORDER BY id ASC', type);
  }
  return db.getAllAsync<Category>('SELECT * FROM categories ORDER BY type ASC, id ASC');
}

export async function createCategory(input: {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}): Promise<void> {
  const db = await getDb();
  if (!input.name.trim()) throw new Error('分類名稱不可為空');
  await db.runAsync(
    'INSERT INTO categories (name, type, icon, color) VALUES (?, ?, ?, ?)',
    input.name.trim(),
    input.type,
    input.icon || '📌',
    input.color || '#64748B'
  );
}

export async function updateCategory(
  id: number,
  input: { name: string; type: CategoryType; icon: string; color: string }
): Promise<void> {
  const db = await getDb();
  if (!input.name.trim()) throw new Error('分類名稱不可為空');
  await db.runAsync(
    'UPDATE categories SET name = ?, type = ?, icon = ?, color = ? WHERE id = ?',
    input.name.trim(),
    input.type,
    input.icon || '📌',
    input.color || '#64748B',
    id
  );
}

export async function deleteCategory(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM budgets WHERE category_id = ?', id);
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

// ---------- Transactions ----------

export async function listTransactions(filters?: {
  month?: string;
  type?: TransactionType | 'all';
  accountId?: number | null;
  categoryId?: number | null;
  query?: string;
}): Promise<Transaction[]> {
  const db = await getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filters?.month) {
    clauses.push('substr(t.date, 1, 7) = ?');
    params.push(filters.month);
  }
  if (filters?.type && filters.type !== 'all') {
    clauses.push('t.type = ?');
    params.push(filters.type);
  }
  if (filters?.accountId) {
    clauses.push('(t.account_id = ? OR t.to_account_id = ?)');
    params.push(filters.accountId, filters.accountId);
  }
  if (filters?.categoryId) {
    clauses.push('t.category_id = ?');
    params.push(filters.categoryId);
  }
  if (filters?.query?.trim()) {
    const like = `%${filters.query.trim()}%`;
    clauses.push('(t.note LIKE ? OR c.name LIKE ? OR a1.name LIKE ? OR a2.name LIKE ?)');
    params.push(like, like, like, like);
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.getAllAsync<Transaction>(
    `
    SELECT
      t.*,
      a1.name AS account_name,
      a1.icon AS account_icon,
      a2.name AS to_account_name,
      a2.icon AS to_account_icon,
      c.name AS category_name,
      c.icon AS category_icon,
      c.color AS category_color
    FROM transactions t
    LEFT JOIN accounts a1 ON a1.id = t.account_id
    LEFT JOIN accounts a2 ON a2.id = t.to_account_id
    LEFT JOIN categories c ON c.id = t.category_id
    ${whereSql}
    ORDER BY t.date DESC, t.id DESC
    `,
    ...params
  );
}

export async function saveTransaction(
  input: {
    id?: number;
    type: TransactionType;
    amount: number;
    date: string;
    account_id: number;
    to_account_id: number | null;
    category_id: number | null;
    note: string;
  }
): Promise<void> {
  const db = await getDb();
  if (!(input.amount > 0)) throw new Error('金額必須大於 0');
  if (input.type === 'transfer') {
    if (!input.to_account_id) throw new Error('請選擇轉入帳戶');
    if (input.to_account_id === input.account_id) throw new Error('轉出與轉入帳戶不可相同');
  }
  const toAcc = input.type === 'transfer' ? input.to_account_id : null;
  const catId = input.type === 'transfer' ? null : input.category_id;

  if (input.id) {
    await db.runAsync(
      `UPDATE transactions
       SET type = ?, amount = ?, date = ?, account_id = ?, to_account_id = ?, category_id = ?, note = ?
       WHERE id = ?`,
      input.type,
      input.amount,
      input.date,
      input.account_id,
      toAcc,
      catId,
      input.note.trim(),
      input.id
    );
  } else {
    await db.runAsync(
      `INSERT INTO transactions (type, amount, date, account_id, to_account_id, category_id, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      input.type,
      input.amount,
      input.date,
      input.account_id,
      toAcc,
      catId,
      input.note.trim(),
      new Date().toISOString()
    );
  }
}

export async function deleteTransaction(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
}

// ---------- Budgets ----------

export async function listBudgets(month: string): Promise<Budget[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number;
    month: string;
    category_id: number;
    amount: number;
    category_name: string;
    category_icon: string;
    category_color: string;
    spent: number;
  }>(
    `
    SELECT
      b.id,
      b.month,
      b.category_id,
      b.amount,
      CASE WHEN b.category_id = 0 THEN '本月總預算' ELSE COALESCE(c.name, '未分類') END AS category_name,
      CASE WHEN b.category_id = 0 THEN '🎯' ELSE COALESCE(c.icon, '📌') END AS category_icon,
      CASE WHEN b.category_id = 0 THEN '#6366F1' ELSE COALESCE(c.color, '#64748B') END AS category_color,
      CASE
        WHEN b.category_id = 0 THEN COALESCE(
          (SELECT SUM(amount) FROM transactions WHERE type = 'expense' AND substr(date, 1, 7) = b.month), 0
        )
        ELSE COALESCE(
          (SELECT SUM(amount) FROM transactions WHERE type = 'expense' AND substr(date, 1, 7) = b.month AND category_id = b.category_id), 0
        )
      END AS spent
    FROM budgets b
    LEFT JOIN categories c ON c.id = b.category_id
    WHERE b.month = ?
    ORDER BY CASE WHEN b.category_id = 0 THEN 0 ELSE 1 END, b.id ASC
    `,
    month
  );

  return rows.map((r) => {
    const pct = r.amount > 0 ? Math.round((r.spent / r.amount) * 1000) / 10 : 0;
    const status: Budget['status'] =
      r.spent > r.amount && r.amount > 0 ? 'over' : pct >= 80 ? 'warning' : 'ok';
    return {
      ...r,
      percent: pct,
      remaining: Math.round((r.amount - r.spent) * 100) / 100,
      status,
    };
  });
}

export async function upsertBudget(month: string, categoryId: number, amount: number): Promise<void> {
  const db = await getDb();
  if (amount < 0) throw new Error('預算金額不可小於 0');
  await db.runAsync(
    `INSERT INTO budgets (month, category_id, amount)
     VALUES (?, ?, ?)
     ON CONFLICT(month, category_id) DO UPDATE SET amount = excluded.amount`,
    month,
    categoryId,
    amount
  );
}

export async function deleteBudget(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM budgets WHERE id = ?', id);
}

// ---------- Dashboard ----------

export async function getDashboardData(month: string): Promise<DashboardData> {
  const db = await getDb();
  const accounts = await listAccounts();
  const netWorth = Math.round(accounts.reduce((sum, a) => sum + a.balance, 0) * 100) / 100;

  const summary = await db.getFirstAsync<{ income: number; expense: number; tx_count: number }>(
    `SELECT
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense,
      COUNT(*) AS tx_count
     FROM transactions
     WHERE substr(date, 1, 7) = ?`,
    month
  );

  const expenseByCategory = await db.getAllAsync<CategoryExpenseStat>(
    `SELECT
      COALESCE(c.id, 0) AS category_id,
      COALESCE(c.name, '未分類') AS name,
      COALESCE(c.icon, '📌') AS icon,
      COALESCE(c.color, '#94A3B8') AS color,
      ROUND(SUM(t.amount), 2) AS total
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.type = 'expense' AND substr(t.date, 1, 7) = ?
     GROUP BY COALESCE(c.id, 0)
     ORDER BY total DESC`,
    month
  );

  const months: string[] = [];
  for (let i = -5; i <= 0; i++) {
    months.push(shiftMonth(month, i));
  }
  const placeholders = months.map(() => '?').join(',');
  const trendRows = await db.getAllAsync<MonthlyTrendPoint>(
    `SELECT
      substr(date, 1, 7) AS month,
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE substr(date, 1, 7) IN (${placeholders})
     GROUP BY substr(date, 1, 7)`,
    ...months
  );
  const trendMap = new Map(trendRows.map((r) => [r.month, r]));
  const monthlyTrend: MonthlyTrendPoint[] = months.map((m) => ({
    month: m,
    income: trendMap.get(m)?.income ?? 0,
    expense: trendMap.get(m)?.expense ?? 0,
  }));

  const budgets = await listBudgets(month);
  const budgetAlerts = budgets.filter((b) => b.status === 'warning' || b.status === 'over');
  const recentTransactions = (await listTransactions({ month })).slice(0, 6);

  const income = Math.round((summary?.income ?? 0) * 100) / 100;
  const expense = Math.round((summary?.expense ?? 0) * 100) / 100;

  return {
    month,
    income,
    expense,
    net: Math.round((income - expense) * 100) / 100,
    netWorth,
    txCount: summary?.tx_count ?? 0,
    expenseByCategory,
    monthlyTrend,
    budgets,
    budgetAlerts,
    recentTransactions,
  };
}

// ---------- Export CSV / Backup / Restore / Demo ----------

export async function generateCsv(month?: string): Promise<string> {
  const txs = await listTransactions(month ? { month } : undefined);
  const typeLabel: Record<TransactionType, string> = {
    expense: '支出',
    income: '收入',
    transfer: '轉帳',
  };
  const escape = (v: string | number | null | undefined) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ['日期', '類型', '分類', '金額', '帳戶', '轉入帳戶', '備註'].join(',');
  const lines = txs.map((t) =>
    [
      t.date,
      typeLabel[t.type],
      t.category_name || (t.type === 'transfer' ? '帳戶轉帳' : '未分類'),
      t.amount,
      t.account_name || '',
      t.to_account_name || '',
      t.note || '',
    ]
      .map(escape)
      .join(',')
  );
  return '\uFEFF' + [header, ...lines].join('\n');
}

export async function exportBackupJson(): Promise<BackupPayload> {
  const db = await getDb();
  const [accounts, categories, transactions, budgets, recurring_rules] = await Promise.all([
    db.getAllAsync<Omit<Account, 'balance'>>('SELECT * FROM accounts ORDER BY id'),
    db.getAllAsync<Category>('SELECT * FROM categories ORDER BY id'),
    db.getAllAsync<
      Pick<
        Transaction,
        'id' | 'type' | 'amount' | 'date' | 'account_id' | 'to_account_id' | 'category_id' | 'note' | 'created_at'
      >
    >('SELECT * FROM transactions ORDER BY id'),
    db.getAllAsync<Pick<Budget, 'id' | 'month' | 'category_id' | 'amount'>>('SELECT * FROM budgets ORDER BY id'),
    db.getAllAsync<
      Pick<
        RecurringRule,
        'id' | 'name' | 'type' | 'amount' | 'day_of_month' | 'account_id' | 'category_id' | 'note' | 'is_active' | 'last_applied_month' | 'created_at'
      >
    >('SELECT * FROM recurring_rules ORDER BY id'),
  ]);

  return {
    version: 2,
    exported_at: new Date().toISOString(),
    accounts,
    categories,
    transactions,
    budgets,
    recurring_rules,
  };
}

export async function restoreBackupJson(payload: BackupPayload): Promise<void> {
  if (
    !payload ||
    !Array.isArray(payload.accounts) ||
    !Array.isArray(payload.categories) ||
    !Array.isArray(payload.transactions) ||
    !Array.isArray(payload.budgets)
  ) {
    throw new Error('備份檔案格式不正確');
  }
  const db = await getDb();
  await db.execAsync('PRAGMA foreign_keys = OFF; BEGIN TRANSACTION;');
  try {
    await db.execAsync('DELETE FROM transactions; DELETE FROM budgets; DELETE FROM recurring_rules; DELETE FROM accounts; DELETE FROM categories;');
    for (const a of payload.accounts) {
      await db.runAsync(
        'INSERT INTO accounts (id, name, type, initial_balance, color, icon, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        a.id,
        a.name,
        a.type,
        Number(a.initial_balance || 0),
        a.color || '#2563EB',
        a.icon || '💳',
        a.created_at || new Date().toISOString()
      );
    }
    for (const c of payload.categories) {
      await db.runAsync(
        'INSERT INTO categories (id, name, type, icon, color) VALUES (?, ?, ?, ?, ?)',
        c.id,
        c.name,
        c.type,
        c.icon || '📌',
        c.color || '#64748B'
      );
    }
    for (const t of payload.transactions) {
      await db.runAsync(
        `INSERT INTO transactions (id, type, amount, date, account_id, to_account_id, category_id, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        t.id,
        t.type,
        Number(t.amount),
        t.date,
        t.account_id,
        t.to_account_id ?? null,
        t.category_id ?? null,
        t.note || '',
        t.created_at || new Date().toISOString()
      );
    }
    for (const b of payload.budgets) {
      await db.runAsync(
        'INSERT INTO budgets (id, month, category_id, amount) VALUES (?, ?, ?, ?)',
        b.id,
        b.month,
        Number(b.category_id || 0),
        Number(b.amount)
      );
    }
    if (Array.isArray(payload.recurring_rules)) {
      for (const r of payload.recurring_rules) {
        await db.runAsync(
          `INSERT INTO recurring_rules (id, name, type, amount, day_of_month, account_id, category_id, note, is_active, last_applied_month, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          r.id,
          r.name,
          r.type,
          Number(r.amount),
          Number(r.day_of_month),
          r.account_id,
          r.category_id ?? null,
          r.note || '',
          Number(r.is_active ?? 1),
          r.last_applied_month ?? null,
          r.created_at || new Date().toISOString()
        );
      }
    }
    await db.execAsync('COMMIT; PRAGMA foreign_keys = ON;');
  } catch (err) {
    await db.execAsync('ROLLBACK; PRAGMA foreign_keys = ON;');
    throw err;
  }
}

export async function seedDemoData(month: string): Promise<number> {
  const db = await getDb();
  const accounts = await listAccounts();
  const categories = await listCategories();
  if (!accounts.length || !categories.length) throw new Error('請先建立帳戶與分類');

  const accByType = new Map(accounts.map((a) => [a.type, a.id]));
  const cashId = accByType.get('cash') ?? accounts[0].id;
  const bankId = accByType.get('bank') ?? accounts[0].id;
  const creditId = accByType.get('credit') ?? accounts[0].id;
  const ewalletId = accByType.get('ewallet') ?? accounts[0].id;

  const catByName = new Map(categories.map((c) => [c.name, c.id]));
  const expFallback = categories.find((c) => c.type === 'expense')!.id;
  const incFallback = categories.find((c) => c.type === 'income')!.id;
  const cid = (name: string, fb: number) => catByName.get(name) ?? fb;

  const prev1 = shiftMonth(month, -1);
  const prev2 = shiftMonth(month, -2);
  const now = new Date().toISOString();

  const rows: [TransactionType, number, string, number, number | null, number | null, string][] = [
    ['income', 68000, `${prev2}-05`, bankId, null, cid('薪資收入', incFallback), '月薪入帳'],
    ['expense', 18500, `${prev2}-10`, bankId, null, cid('居住水電', expFallback), '房租與水電'],
    ['expense', 9200, `${prev2}-18`, creditId, null, cid('餐飲美食', expFallback), '餐飲與聚餐'],
    ['expense', 4300, `${prev2}-22`, ewalletId, null, cid('日常購物', expFallback), '生活用品'],
    ['income', 70000, `${prev1}-05`, bankId, null, cid('薪資收入', incFallback), '月薪入帳'],
    ['expense', 18500, `${prev1}-10`, bankId, null, cid('居住水電', expFallback), '房租與水電'],
    ['expense', 10500, `${prev1}-15`, creditId, null, cid('餐飲美食', expFallback), '外食與聚餐'],
    ['expense', 3200, `${prev1}-20`, ewalletId, null, cid('交通通勤', expFallback), '通勤與油資'],
    ['expense', 5400, `${prev1}-25`, creditId, null, cid('休閒娛樂', expFallback), '遊戲與影音'],
    ['income', 72000, `${month}-05`, bankId, null, cid('薪資收入', incFallback), '本月薪資'],
    ['income', 4800, `${month}-12`, bankId, null, cid('投資理財', incFallback), 'ETF 季配息'],
    ['expense', 18500, `${month}-03`, bankId, null, cid('居住水電', expFallback), '房租與水電費'],
    ['expense', 165, `${month}-04`, cashId, null, cid('咖啡飲料', expFallback), '手沖拿鐵'],
    ['expense', 1200, `${month}-06`, ewalletId, null, cid('交通通勤', expFallback), 'TPASS 通勤月票'],
    ['expense', 2450, `${month}-08`, creditId, null, cid('日常購物', expFallback), '日用品採買'],
    ['expense', 1880, `${month}-10`, creditId, null, cid('餐飲美食', expFallback), '週末聚餐'],
    ['expense', 2990, `${month}-11`, creditId, null, cid('學習進修', expFallback), '線上技術課程'],
    ['expense', 4650, `${month}-14`, creditId, null, cid('餐飲美食', expFallback), '家庭聚餐'],
    ['expense', 2180, `${month}-15`, ewalletId, null, cid('休閒娛樂', expFallback), '遊戲特賣'],
  ];
  if (bankId !== cashId) rows.push(['transfer', 3000, `${month}-07`, bankId, cashId, null, 'ATM 提領現金']);
  if (bankId !== creditId) rows.push(['transfer', 8000, `${month}-15`, bankId, creditId, null, '繳納信用卡費']);

  for (const r of rows) {
    await db.runAsync(
      `INSERT INTO transactions (type, amount, date, account_id, to_account_id, category_id, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      r[0],
      r[1],
      r[2],
      r[3],
      r[4],
      r[5],
      r[6],
      now
    );
  }

  await upsertBudget(month, 0, 35000);
  await upsertBudget(month, cid('餐飲美食', expFallback), 6000);
  await upsertBudget(month, cid('休閒娛樂', expFallback), 2500);
  return rows.length;
}
