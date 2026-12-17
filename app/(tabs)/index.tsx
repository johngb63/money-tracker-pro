import React from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { TransactionRow } from '@/components/TransactionRow';
import { ACCOUNT_TYPE_META } from '@/theme';
import { formatCurrency } from '@/utils/format';
import { seedDemoData } from '@/db/database';

export default function HomeScreen() {
  const {
    theme,
    month,
    accounts,
    dashboard,
    loading,
    refreshAll,
    openQuickAdd,
    autoAppliedBills,
    dismissAutoAppliedBills,
  } = useApp();
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  };

  const handleLoadDemo = async () => {
    try {
      const count = await seedDemoData(month);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await refreshAll();
      Alert.alert('已載入範例資料', `已建立 ${count} 筆示範交易與本月預算，立即前往報表查看圖表效果！`);
    } catch (e: any) {
      Alert.alert('載入失敗', e?.message || '無法載入範例資料');
    }
  };

  const income = dashboard?.income ?? 0;
  const expense = dashboard?.expense ?? 0;
  const net = dashboard?.net ?? 0;
  const netWorth = dashboard?.netWorth ?? 0;
  const alerts = dashboard?.budgetAlerts ?? [];
  const recent = dashboard?.recentTransactions ?? [];

  const ratioTotal = Math.max(income + expense, 1);
  const incomePct = Math.round((income / ratioTotal) * 100);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View>
            <Text style={[styles.appSub, { color: theme.textMuted }]}>光語記帳 Pro</Text>
            <Text style={[styles.appTitle, { color: theme.text }]}>財務總覽</Text>
          </View>
          <MonthSwitcher />
        </View>

        {/* Hero Gradient Card */}
        <LinearGradient
          colors={theme.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroLabel}>總淨資產</Text>
              <Text style={styles.heroAmount}>{formatCurrency(netWorth)}</Text>
            </View>
            <View style={styles.heroBadge}>
              <Ionicons name="shield-checkmark" size={14} color="#FFF" />
              <Text style={styles.heroBadgeText}>本機加密儲存</Text>
            </View>
          </View>

          <View style={styles.heroMetrics}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>本月收入</Text>
              <Text style={styles.metricVal}>{formatCurrency(income)}</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>本月支出</Text>
              <Text style={styles.metricVal}>{formatCurrency(expense)}</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>本月結餘</Text>
              <Text style={styles.metricVal}>{formatCurrency(net, true)}</Text>
            </View>
          </View>

          {/* Income vs Expense Glowing Bar */}
          <View style={styles.ratioTrack}>
            <View style={[styles.ratioIncome, { width: `${incomePct}%` }]} />
          </View>
        </LinearGradient>

        {/* Auto-applied Recurring Bills Notice */}
        {autoAppliedBills.length > 0 ? (
          <Pressable
            onPress={dismissAutoAppliedBills}
            style={[
              styles.alertCard,
              {
                backgroundColor: theme.primarySoft,
                borderColor: theme.primary,
              },
            ]}
          >
            <Ionicons name="repeat" size={22} color={theme.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.alertTitle, { color: theme.text }]}>
                已自動入帳 {autoAppliedBills.length} 筆固定帳單
              </Text>
              <Text style={[styles.alertSub, { color: theme.textMuted }]} numberOfLines={2}>
                {autoAppliedBills.join('、')}（點擊關閉提醒）
              </Text>
            </View>
            <Ionicons name="close" size={18} color={theme.textMuted} />
          </Pressable>
        ) : null}

        {/* Budget Alerts Banner */}
        {alerts.length > 0 ? (
          <Pressable
            onPress={() => router.push('/(tabs)/accounts')}
            style={[
              styles.alertCard,
              {
                backgroundColor: alerts.some((a) => a.status === 'over') ? theme.dangerSoft : theme.warningSoft,
                borderColor: alerts.some((a) => a.status === 'over') ? theme.danger : theme.warning,
              },
            ]}
          >
            <Ionicons
              name="warning"
              size={22}
              color={alerts.some((a) => a.status === 'over') ? theme.danger : theme.warning}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.alertTitle, { color: theme.text }]}>
                預算提醒（{alerts.length} 項需留意）
              </Text>
              <Text style={[styles.alertSub, { color: theme.textMuted }]} numberOfLines={2}>
                {alerts
                  .map((a) => `${a.category_name} 已使用 ${a.percent}%`)
                  .join(' · ')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </Pressable>
        ) : null}

        {/* Accounts Strip */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>我的帳戶</Text>
          <Pressable onPress={() => router.push('/(tabs)/accounts')}>
            <Text style={[styles.linkText, { color: theme.primary }]}>管理全部</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.accScroll}>
          {accounts.map((acc) => {
            const meta = ACCOUNT_TYPE_META[acc.type];
            return (
              <LinearGradient
                key={acc.id}
                colors={meta.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.accCard}
              >
                <View style={styles.accTop}>
                  <Text style={styles.accIcon}>{acc.icon}</Text>
                  <Text style={styles.accType}>{meta.label}</Text>
                </View>
                <Text style={styles.accName} numberOfLines={1}>
                  {acc.name}
                </Text>
                <Text style={styles.accBal}>{formatCurrency(acc.balance)}</Text>
              </LinearGradient>
            );
          })}
        </ScrollView>

        {/* Recent Transactions */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>近期收支</Text>
          <Pressable onPress={() => router.push('/(tabs)/transactions')}>
            <Text style={[styles.linkText, { color: theme.primary }]}>查看全部</Text>
          </Pressable>
        </View>

        {!loading && recent.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={{ fontSize: 34 }}>✨</Text>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>本月還沒有記帳紀錄</Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              點擊右下角「＋」開始記下第一筆收支，或先載入範例資料體驗完整報表與預算警示。
            </Text>
            <View style={styles.emptyActions}>
              <Pressable
                onPress={() => openQuickAdd()}
                style={[styles.emptyBtn, { backgroundColor: theme.primary }]}
              >
                <Text style={styles.emptyBtnText}>立即記一筆</Text>
              </Pressable>
              <Pressable
                onPress={handleLoadDemo}
                style={[styles.emptyBtn, { backgroundColor: theme.primarySoft }]}
              >
                <Text style={[styles.emptyBtnText, { color: theme.primary }]}>載入範例資料</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {recent.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} theme={theme} onPress={(t) => openQuickAdd(t)} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, paddingBottom: 110, gap: 16 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appSub: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  appTitle: { fontSize: 26, fontWeight: '900', marginTop: 2 },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    gap: 16,
    shadowColor: '#4F46E5',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600' },
  heroAmount: { color: '#FFF', fontSize: 30, fontWeight: '900', marginTop: 4, letterSpacing: 0.3 },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroBadgeText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  heroMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  metricBox: { flex: 1, alignItems: 'center', gap: 4 },
  metricDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)' },
  metricLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '600' },
  metricVal: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  ratioTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(244, 63, 94, 0.75)',
    overflow: 'hidden',
  },
  ratioIncome: {
    height: '100%',
    backgroundColor: '#34D399',
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.2,
  },
  alertTitle: { fontSize: 14, fontWeight: '800' },
  alertSub: { fontSize: 12, marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  linkText: { fontSize: 13, fontWeight: '700' },
  accScroll: { gap: 12, paddingRight: 8 },
  accCard: {
    width: 156,
    borderRadius: 18,
    padding: 14,
    gap: 8,
  },
  accTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  accIcon: { fontSize: 22 },
  accType: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(0,0,0,0.18)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  accName: { color: '#FFF', fontSize: 14, fontWeight: '700', marginTop: 4 },
  accBal: { color: '#FFF', fontSize: 17, fontWeight: '900' },
  emptyCard: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
  emptyActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  emptyBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  emptyBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
});
