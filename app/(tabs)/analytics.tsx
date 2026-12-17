import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { DonutChart } from '@/components/DonutChart';
import { MonthlyTrendChart } from '@/components/MonthlyTrendChart';
import { formatCurrency } from '@/utils/format';

export default function AnalyticsScreen() {
  const { theme, dashboard, month } = useApp();

  const income = dashboard?.income ?? 0;
  const expense = dashboard?.expense ?? 0;
  const net = dashboard?.net ?? 0;
  const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;

  const [y, m] = month.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const avgDailyExpense = Math.round(expense / Math.max(daysInMonth, 1));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Text style={[styles.title, { color: theme.text }]}>統計報表</Text>
          <MonthSwitcher />
        </View>

        {/* KPI Cards */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>本月儲蓄率</Text>
            <Text style={[styles.kpiValue, { color: savingsRate >= 0 ? theme.income : theme.expense }]}>
              {savingsRate}%
            </Text>
            <Text style={[styles.kpiSub, { color: theme.textSubtle }]}>
              結餘 {formatCurrency(net, true)}
            </Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>日均支出</Text>
            <Text style={[styles.kpiValue, { color: theme.expense }]}>
              {formatCurrency(avgDailyExpense)}
            </Text>
            <Text style={[styles.kpiSub, { color: theme.textSubtle }]}>
              共 {dashboard?.txCount ?? 0} 筆紀錄
            </Text>
          </View>
        </View>

        {/* Donut Chart Card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>支出分類佔比</Text>
          <DonutChart data={dashboard?.expenseByCategory ?? []} theme={theme} />
        </View>

        {/* Monthly Trend Card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>近 6 個月收支趨勢</Text>
          <MonthlyTrendChart data={dashboard?.monthlyTrend ?? []} theme={theme} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, paddingBottom: 110, gap: 16 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 24, fontWeight: '900' },
  kpiRow: { flexDirection: 'row', gap: 12 },
  kpiCard: {
    flex: 1,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 4,
  },
  kpiLabel: { fontSize: 12, fontWeight: '700' },
  kpiValue: { fontSize: 22, fontWeight: '900', marginTop: 2 },
  kpiSub: { fontSize: 11, fontWeight: '600' },
  card: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
  },
  cardTitle: { fontSize: 16, fontWeight: '800' },
});
