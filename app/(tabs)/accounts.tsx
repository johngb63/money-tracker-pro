import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/context/AppContext';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { Account, AccountType, Budget, CategoryType, RecurringRule } from '@/types';
import { ACCOUNT_TYPE_META, EMOJI_PRESETS } from '@/theme';
import {
  applyRecurringRuleNow,
  createAccount,
  deleteAccount,
  deleteBudget,
  deleteRecurringRule,
  saveRecurringRule,
  toggleRecurringRule,
  updateAccount,
  upsertBudget,
} from '@/db/database';
import { formatCurrency, getCurrentMonth } from '@/utils/format';

export default function AccountsAndBudgetsScreen() {
  const { theme, month, accounts, categories, recurringRules, dashboard, refreshAll } = useApp();
  const budgets = dashboard?.budgets ?? [];
  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const currentMonth = getCurrentMonth();

  // Recurring bill modal state
  const [recModal, setRecModal] = useState(false);
  const [editingRec, setEditingRec] = useState<RecurringRule | null>(null);
  const [recName, setRecName] = useState('');
  const [recType, setRecType] = useState<CategoryType>('expense');
  const [recAmt, setRecAmt] = useState('');
  const [recDay, setRecDay] = useState('5');
  const [recAccId, setRecAccId] = useState<number>(0);
  const [recCatId, setRecCatId] = useState<number | null>(null);
  const [recNote, setRecNote] = useState('');

  // Account modal state
  const [accModal, setAccModal] = useState(false);
  const [editingAcc, setEditingAcc] = useState<Account | null>(null);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<AccountType>('bank');
  const [accInitial, setAccInitial] = useState('0');
  const [accIcon, setAccIcon] = useState('🏦');

  // Budget modal state
  const [budgetModal, setBudgetModal] = useState(false);
  const [budgetCatId, setBudgetCatId] = useState<number>(0);
  const [budgetAmt, setBudgetAmt] = useState('');

  const openAccModal = (acc?: Account) => {
    if (acc) {
      setEditingAcc(acc);
      setAccName(acc.name);
      setAccType(acc.type);
      setAccInitial(String(acc.initial_balance));
      setAccIcon(acc.icon);
    } else {
      setEditingAcc(null);
      setAccName('');
      setAccType('bank');
      setAccInitial('0');
      setAccIcon('🏦');
    }
    setAccModal(true);
  };

  const handleSaveAccount = async () => {
    try {
      const payload = {
        name: accName,
        type: accType,
        initial_balance: parseFloat(accInitial) || 0,
        color: ACCOUNT_TYPE_META[accType].gradient[0],
        icon: accIcon || ACCOUNT_TYPE_META[accType].defaultIcon,
      };
      if (editingAcc) {
        await updateAccount(editingAcc.id, payload);
      } else {
        await createAccount(payload);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setAccModal(false);
      await refreshAll();
    } catch (e: any) {
      Alert.alert('儲存失敗', e?.message || '無法儲存帳戶');
    }
  };

  const handleDeleteAccount = (acc: Account) => {
    Alert.alert('刪除帳戶', `確定要刪除「${acc.name}」嗎？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAccount(acc.id);
            setAccModal(false);
            await refreshAll();
          } catch (e: any) {
            Alert.alert('無法刪除', e?.message || '刪除失敗');
          }
        },
      },
    ]);
  };

  const openBudgetModal = (b?: Budget) => {
    if (b) {
      setBudgetCatId(b.category_id);
      setBudgetAmt(String(b.amount));
    } else {
      setBudgetCatId(0);
      setBudgetAmt('');
    }
    setBudgetModal(true);
  };

  const handleSaveBudget = async () => {
    const val = parseFloat(budgetAmt);
    if (Number.isNaN(val) || val <= 0) {
      Alert.alert('金額錯誤', '請輸入大於 0 的預算金額');
      return;
    }
    try {
      await upsertBudget(month, budgetCatId, val);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setBudgetModal(false);
      await refreshAll();
    } catch (e: any) {
      Alert.alert('儲存失敗', e?.message || '無法儲存預算');
    }
  };

  const handleDeleteBudget = (b: Budget) => {
    Alert.alert('移除預算', `確定要刪除「${b.category_name}」的本月預算嗎？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          await deleteBudget(b.id);
          await refreshAll();
        },
      },
    ]);
  };

  const openRecModal = (r?: RecurringRule) => {
    if (r) {
      setEditingRec(r);
      setRecName(r.name);
      setRecType(r.type);
      setRecAmt(String(r.amount));
      setRecDay(String(r.day_of_month));
      setRecAccId(r.account_id);
      setRecCatId(r.category_id);
      setRecNote(r.note || '');
    } else {
      setEditingRec(null);
      setRecName('');
      setRecType('expense');
      setRecAmt('');
      setRecDay('5');
      setRecAccId(accounts[0]?.id ?? 0);
      setRecCatId(categories.find((c) => c.type === 'expense')?.id ?? null);
      setRecNote('');
    }
    setRecModal(true);
  };

  const handleSaveRec = async () => {
    const amt = parseFloat(recAmt);
    const day = parseInt(recDay, 10);
    if (!recName.trim()) return Alert.alert('請填寫名稱', '例如：房租、Netflix、月薪');
    if (Number.isNaN(amt) || amt <= 0) return Alert.alert('金額錯誤', '請輸入大於 0 的金額');
    if (Number.isNaN(day) || day < 1 || day > 28) return Alert.alert('日期錯誤', '每月入帳日請填 1～28');
    if (!recAccId) return Alert.alert('請選擇帳戶', '請選擇入帳或扣款帳戶');
    try {
      await saveRecurringRule({
        id: editingRec?.id,
        name: recName,
        type: recType,
        amount: amt,
        day_of_month: day,
        account_id: recAccId,
        category_id: recCatId,
        note: recNote,
        is_active: editingRec?.is_active ?? 1,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setRecModal(false);
      await refreshAll();
    } catch (e: any) {
      Alert.alert('儲存失敗', e?.message || '無法儲存固定帳單');
    }
  };

  const handleDeleteRec = (r: RecurringRule) => {
    Alert.alert('刪除固定帳單', `確定要刪除「${r.name}」排程嗎？已產生的歷史交易會保留。`, [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          await deleteRecurringRule(r.id);
          setRecModal(false);
          await refreshAll();
        },
      },
    ]);
  };

  const handleRunRecNow = async (r: RecurringRule) => {
    try {
      await applyRecurringRuleNow(r.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await refreshAll();
      Alert.alert('已立即入帳', `已將「${r.name}」記入 ${currentMonth} 的收支明細！`);
    } catch (e: any) {
      Alert.alert('執行失敗', e?.message || '無法入帳');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Text style={[styles.title, { color: theme.text }]}>帳戶與預算</Text>
          <MonthSwitcher />
        </View>

        {/* Accounts Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>多帳戶管理</Text>
          <Pressable onPress={() => openAccModal()} style={[styles.addBtn, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="add" size={16} color={theme.primary} />
            <Text style={[styles.addBtnText, { color: theme.primary }]}>新增帳戶</Text>
          </Pressable>
        </View>

        <View style={styles.accGrid}>
          {accounts.map((acc) => {
            const meta = ACCOUNT_TYPE_META[acc.type];
            return (
              <Pressable key={acc.id} onPress={() => openAccModal(acc)} style={styles.accCardWrap}>
                <LinearGradient
                  colors={meta.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.accCard}
                >
                  <View style={styles.accCardTop}>
                    <Text style={styles.accIcon}>{acc.icon}</Text>
                    <Text style={styles.accBadge}>{meta.label}</Text>
                  </View>
                  <Text style={styles.accName} numberOfLines={1}>
                    {acc.name}
                  </Text>
                  <Text style={styles.accBalance}>{formatCurrency(acc.balance)}</Text>
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>

        {/* Budgets Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>每月預算與警示</Text>
          <Pressable onPress={() => openBudgetModal()} style={[styles.addBtn, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="add" size={16} color={theme.primary} />
            <Text style={[styles.addBtnText, { color: theme.primary }]}>設定預算</Text>
          </Pressable>
        </View>

        {budgets.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>
              本月尚未設定預算。點擊「設定預算」建立總預算或各分類上限，達 80% 與超支時會自動提醒。
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {budgets.map((b) => {
              const barColor =
                b.status === 'over' ? theme.danger : b.status === 'warning' ? theme.warning : theme.income;
              const widthPct = `${Math.min(b.percent, 100)}%` as const;
              return (
                <Pressable
                  key={b.id}
                  onPress={() => openBudgetModal(b)}
                  onLongPress={() => handleDeleteBudget(b)}
                  style={[styles.budgetCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
                >
                  <View style={styles.budgetTop}>
                    <View style={styles.budgetLeft}>
                      <Text style={{ fontSize: 19 }}>{b.category_icon}</Text>
                      <Text style={[styles.budgetName, { color: theme.text }]}>{b.category_name}</Text>
                    </View>
                    <View style={[styles.statusTag, { backgroundColor: barColor + '26' }]}>
                      <Text style={[styles.statusText, { color: barColor }]}>
                        {b.status === 'over' ? '已超支' : b.status === 'warning' ? '即將達標' : '正常'} {b.percent}%
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.track, { backgroundColor: theme.divider }]}>
                    <View style={[styles.fill, { width: widthPct, backgroundColor: barColor }]} />
                  </View>

                  <View style={styles.budgetBottom}>
                    <Text style={[styles.budgetSub, { color: theme.textMuted }]}>
                      已支出 {formatCurrency(b.spent)} / 上限 {formatCurrency(b.amount)}
                    </Text>
                    <Text style={[styles.budgetRem, { color: b.remaining < 0 ? theme.danger : theme.textMuted }]}>
                      {b.remaining < 0
                        ? `超支 ${formatCurrency(Math.abs(b.remaining))}`
                        : `剩餘 ${formatCurrency(b.remaining)}`}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Recurring Bills Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>固定帳單（自動記帳）</Text>
          <Pressable onPress={() => openRecModal()} style={[styles.addBtn, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="add" size={16} color={theme.primary} />
            <Text style={[styles.addBtnText, { color: theme.primary }]}>新增排程</Text>
          </Pressable>
        </View>

        {recurringRules.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>
              可設定每月固定房租、Netflix、手機費或薪資。到了指定日期開啟 App 時會自動幫你入帳！
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {recurringRules.map((r) => {
              const appliedThisMonth = r.last_applied_month === currentMonth;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => openRecModal(r)}
                  style={[
                    styles.budgetCard,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.cardBorder,
                      opacity: r.is_active ? 1 : 0.55,
                    },
                  ]}
                >
                  <View style={styles.budgetTop}>
                    <View style={styles.budgetLeft}>
                      <Text style={{ fontSize: 19 }}>{r.category_icon || '🔁'}</Text>
                      <View>
                        <Text style={[styles.budgetName, { color: theme.text }]}>{r.name}</Text>
                        <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                          每月 {r.day_of_month} 日 · {r.account_icon} {r.account_name}
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={Boolean(r.is_active)}
                      onValueChange={async (val) => {
                        await toggleRecurringRule(r.id, val);
                        await refreshAll();
                      }}
                      trackColor={{ false: '#CBD5E1', true: theme.primary }}
                    />
                  </View>

                  <View style={styles.budgetBottom}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '800',
                        color: r.type === 'income' ? theme.income : theme.expense,
                      }}
                    >
                      {r.type === 'income' ? '+' : '-'}
                      {formatCurrency(r.amount)}
                    </Text>

                    {appliedThisMonth ? (
                      <View style={[styles.statusTag, { backgroundColor: theme.incomeSoft }]}>
                        <Text style={[styles.statusText, { color: theme.income }]}>本月已入帳</Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => handleRunRecNow(r)}
                        style={[styles.statusTag, { backgroundColor: theme.primarySoft }]}
                      >
                        <Text style={[styles.statusText, { color: theme.primary }]}>立即入帳</Text>
                      </Pressable>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Account Modal */}
      <Modal visible={accModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAccModal(false)}>
        <View style={[styles.modalWrap, { backgroundColor: theme.bg }]}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setAccModal(false)}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {editingAcc ? '編輯帳戶' : '新增帳戶'}
            </Text>
            {editingAcc ? (
              <Pressable onPress={() => handleDeleteAccount(editingAcc)}>
                <Ionicons name="trash-outline" size={22} color={theme.danger} />
              </Pressable>
            ) : (
              <View style={{ width: 24 }} />
            )}
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={[styles.label, { color: theme.textMuted }]}>帳戶類型</Text>
            <View style={styles.typeGrid}>
              {(Object.keys(ACCOUNT_TYPE_META) as AccountType[]).map((t) => {
                const active = accType === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => {
                      setAccType(t);
                      setAccIcon(ACCOUNT_TYPE_META[t].defaultIcon);
                    }}
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor: active ? theme.primarySoft : theme.card,
                        borderColor: active ? theme.primary : theme.cardBorder,
                      },
                    ]}
                  >
                    <Text>{ACCOUNT_TYPE_META[t].defaultIcon}</Text>
                    <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
                      {ACCOUNT_TYPE_META[t].label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>帳戶名稱</Text>
            <TextInput
              value={accName}
              onChangeText={setAccName}
              placeholder="例如：國泰世華、LINE Pay、中信卡"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]}
            />

            <Text style={[styles.label, { color: theme.textMuted }]}>初始餘額 (NT$)</Text>
            <TextInput
              value={accInitial}
              onChangeText={setAccInitial}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]}
            />

            <Text style={[styles.label, { color: theme.textMuted }]}>圖示</Text>
            <View style={styles.emojiGrid}>
              {EMOJI_PRESETS.slice(12).map((em) => (
                <Pressable
                  key={em}
                  onPress={() => setAccIcon(em)}
                  style={[
                    styles.emojiBtn,
                    {
                      backgroundColor: accIcon === em ? theme.primarySoft : theme.card,
                      borderColor: accIcon === em ? theme.primary : theme.cardBorder,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 20 }}>{em}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable onPress={handleSaveAccount} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              <Text style={styles.primaryBtnText}>儲存帳戶</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      {/* Budget Modal */}
      <Modal visible={budgetModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setBudgetModal(false)}>
        <View style={[styles.modalWrap, { backgroundColor: theme.bg }]}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setBudgetModal(false)}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
            <Text style={[styles.modalTitle, { color: theme.text }]}>設定 {month} 預算</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={[styles.label, { color: theme.textMuted }]}>預算項目</Text>
            <View style={styles.catList}>
              <Pressable
                onPress={() => setBudgetCatId(0)}
                style={[
                  styles.catOption,
                  {
                    backgroundColor: budgetCatId === 0 ? theme.primarySoft : theme.card,
                    borderColor: budgetCatId === 0 ? theme.primary : theme.cardBorder,
                  },
                ]}
              >
                <Text>🎯</Text>
                <Text style={{ color: theme.text, fontWeight: '700' }}>本月總預算</Text>
              </Pressable>
              {expenseCategories.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setBudgetCatId(c.id)}
                  style={[
                    styles.catOption,
                    {
                      backgroundColor: budgetCatId === c.id ? theme.primarySoft : theme.card,
                      borderColor: budgetCatId === c.id ? theme.primary : theme.cardBorder,
                    },
                  ]}
                >
                  <Text>{c.icon}</Text>
                  <Text style={{ color: theme.text, fontWeight: '700' }}>{c.name}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>預算上限 (NT$)</Text>
            <TextInput
              value={budgetAmt}
              onChangeText={setBudgetAmt}
              keyboardType="numeric"
              placeholder="例如：30000"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]}
            />

            <Pressable onPress={handleSaveBudget} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              <Text style={styles.primaryBtnText}>儲存預算</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      {/* Recurring Bill Modal */}
      <Modal visible={recModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setRecModal(false)}>
        <View style={[styles.modalWrap, { backgroundColor: theme.bg }]}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setRecModal(false)}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {editingRec ? '編輯固定帳單' : '新增固定帳單'}
            </Text>
            {editingRec ? (
              <Pressable onPress={() => handleDeleteRec(editingRec)}>
                <Ionicons name="trash-outline" size={22} color={theme.danger} />
              </Pressable>
            ) : (
              <View style={{ width: 24 }} />
            )}
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={[styles.label, { color: theme.textMuted }]}>類型</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {(['expense', 'income'] as const).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => {
                    setRecType(t);
                    setRecCatId(categories.find((c) => c.type === t)?.id ?? null);
                  }}
                  style={[
                    styles.typeBtn,
                    {
                      flex: 1,
                      justifyContent: 'center',
                      backgroundColor: recType === t ? theme.primarySoft : theme.card,
                      borderColor: recType === t ? theme.primary : theme.cardBorder,
                    },
                  ]}
                >
                  <Text style={{ color: theme.text, fontWeight: '700' }}>
                    {t === 'expense' ? '固定支出' : '固定收入'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>帳單名稱</Text>
            <TextInput
              value={recName}
              onChangeText={setRecName}
              placeholder="例如：房租、Netflix、iCloud、月薪"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]}
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 2 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>金額 (NT$)</Text>
                <TextInput
                  value={recAmt}
                  onChangeText={setRecAmt}
                  keyboardType="numeric"
                  placeholder="例如：18000"
                  placeholderTextColor={theme.textSubtle}
                  style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>每月幾號 (1-28)</Text>
                <TextInput
                  value={recDay}
                  onChangeText={setRecDay}
                  keyboardType="number-pad"
                  placeholder="5"
                  placeholderTextColor={theme.textSubtle}
                  style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>帳戶</Text>
            <View style={styles.catList}>
              {accounts.map((a) => (
                <Pressable
                  key={a.id}
                  onPress={() => setRecAccId(a.id)}
                  style={[
                    styles.catOption,
                    {
                      backgroundColor: recAccId === a.id ? theme.primarySoft : theme.card,
                      borderColor: recAccId === a.id ? theme.primary : theme.cardBorder,
                    },
                  ]}
                >
                  <Text>{a.icon}</Text>
                  <Text style={{ color: theme.text, fontWeight: '700' }}>{a.name}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>分類</Text>
            <View style={styles.catList}>
              {categories
                .filter((c) => c.type === recType)
                .map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => setRecCatId(c.id)}
                    style={[
                      styles.catOption,
                      {
                        backgroundColor: recCatId === c.id ? theme.primarySoft : theme.card,
                        borderColor: recCatId === c.id ? theme.primary : theme.cardBorder,
                      },
                    ]}
                  >
                    <Text>{c.icon}</Text>
                    <Text style={{ color: theme.text, fontWeight: '700' }}>{c.name}</Text>
                  </Pressable>
                ))}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>備註（選填）</Text>
            <TextInput
              value={recNote}
              onChangeText={setRecNote}
              placeholder="例如：自動扣款"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]}
            />

            <Pressable onPress={handleSaveRec} style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              <Text style={styles.primaryBtnText}>儲存固定帳單</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, paddingBottom: 110, gap: 16 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 24, fontWeight: '900' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addBtnText: { fontSize: 12, fontWeight: '800' },
  accGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  accCardWrap: { width: '48%' },
  accCard: { borderRadius: 18, padding: 14, gap: 6 },
  accCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  accIcon: { fontSize: 22 },
  accBadge: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  accName: { color: '#FFF', fontSize: 14, fontWeight: '700', marginTop: 4 },
  accBalance: { color: '#FFF', fontSize: 17, fontWeight: '900' },
  emptyCard: { padding: 16, borderRadius: 16, borderWidth: 1 },
  budgetCard: { padding: 15, borderRadius: 18, borderWidth: 1, gap: 10 },
  budgetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  budgetLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  budgetName: { fontSize: 15, fontWeight: '800' },
  statusTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusText: { fontSize: 11, fontWeight: '800' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  budgetBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  budgetSub: { fontSize: 12, fontWeight: '600' },
  budgetRem: { fontSize: 12, fontWeight: '800' },
  modalWrap: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
  },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  modalBody: { paddingHorizontal: 18, paddingBottom: 40, gap: 12 },
  label: { fontSize: 13, fontWeight: '700', marginTop: 4 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeBtn: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.2,
  },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15 },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emojiBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  primaryBtn: {
    marginTop: 14,
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
