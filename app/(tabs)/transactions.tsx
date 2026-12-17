import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { TransactionRow } from '@/components/TransactionRow';
import { Transaction, TransactionType } from '@/types';
import { formatCurrency, formatDateHeader } from '@/utils/format';

export default function TransactionsScreen() {
  const { theme, transactions, accounts, openQuickAdd } = useApp();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [accountFilter, setAccountFilter] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (accountFilter && t.account_id !== accountFilter && t.to_account_id !== accountFilter) {
        return false;
      }
      if (q) {
        const hay = `${t.note} ${t.category_name || ''} ${t.account_name || ''} ${t.to_account_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, query, typeFilter, accountFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const arr = map.get(tx.date) || [];
      arr.push(tx);
      map.set(tx.date, arr);
    }
    return Array.from(map.entries()).map(([date, items]) => {
      const dayIncome = items.filter((i) => i.type === 'income').reduce((s, i) => s + i.amount, 0);
      const dayExpense = items.filter((i) => i.type === 'expense').reduce((s, i) => s + i.amount, 0);
      return { date, items, dayIncome, dayExpense };
    });
  }, [filtered]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top']}>
      <View style={styles.headerWrap}>
        <View style={styles.topBar}>
          <Text style={[styles.title, { color: theme.text }]}>收支明細</Text>
          <MonthSwitcher />
        </View>

        {/* Search */}
        <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Ionicons name="search" size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="搜尋備註、分類或帳戶..."
            placeholderTextColor={theme.textSubtle}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={theme.textSubtle} />
            </Pressable>
          ) : null}
        </View>

        {/* Type filter pills */}
        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: '全部' },
              { key: 'expense', label: '支出' },
              { key: 'income', label: '收入' },
              { key: 'transfer', label: '轉帳' },
            ] as const
          ).map((f) => {
            const active = typeFilter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setTypeFilter(f.key)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? theme.primary : theme.card,
                    borderColor: active ? theme.primary : theme.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.pillText, { color: active ? '#FFF' : theme.textMuted }]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Account filter pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.accFilterRow}>
          <Pressable
            onPress={() => setAccountFilter(null)}
            style={[
              styles.accPill,
              {
                backgroundColor: accountFilter === null ? theme.primarySoft : theme.card,
                borderColor: accountFilter === null ? theme.primary : theme.cardBorder,
              },
            ]}
          >
            <Text style={[styles.accPillText, { color: accountFilter === null ? theme.primary : theme.textMuted }]}>
              全部帳戶
            </Text>
          </Pressable>
          {accounts.map((a) => {
            const active = accountFilter === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => setAccountFilter(active ? null : a.id)}
                style={[
                  styles.accPill,
                  {
                    backgroundColor: active ? theme.primarySoft : theme.card,
                    borderColor: active ? theme.primary : theme.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.accPillText, { color: active ? theme.primary : theme.textMuted }]}>
                  {a.icon} {a.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.listContent}>
        {grouped.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 32 }}>🧾</Text>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>沒有符合條件的交易紀錄</Text>
          </View>
        ) : (
          grouped.map((g) => (
            <View key={g.date} style={styles.group}>
              <View style={styles.groupHeader}>
                <Text style={[styles.groupDate, { color: theme.textMuted }]}>
                  {formatDateHeader(g.date)}
                </Text>
                <Text style={[styles.groupTotal, { color: theme.textSubtle }]}>
                  {g.dayIncome > 0 ? `收 ${formatCurrency(g.dayIncome)}  ` : ''}
                  {g.dayExpense > 0 ? `支 ${formatCurrency(g.dayExpense)}` : ''}
                </Text>
              </View>
              <View style={{ gap: 8 }}>
                {g.items.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} theme={theme} onPress={(t) => openQuickAdd(t)} />
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerWrap: { paddingHorizontal: 18, paddingTop: 12, gap: 10 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 24, fontWeight: '900' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14 },
  filterRow: { flexDirection: 'row', gap: 8 },
  pill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillText: { fontSize: 13, fontWeight: '700' },
  accFilterRow: { gap: 8, paddingBottom: 4 },
  accPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  accPillText: { fontSize: 12, fontWeight: '700' },
  listContent: { padding: 18, paddingBottom: 110, gap: 16 },
  group: { gap: 8 },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  groupDate: { fontSize: 13, fontWeight: '800' },
  groupTotal: { fontSize: 12, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyText: { fontSize: 14, fontWeight: '600' },
});
