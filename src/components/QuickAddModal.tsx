import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { TransactionType } from '@/types';
import { deleteTransaction, saveTransaction } from '@/db/database';
import { evaluateSimpleExpression, getTodayDate } from '@/utils/format';

const KEYPAD = [
  ['7', '8', '9', '+'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', '⌫'],
  ['C', '0', '.', '='],
];

export function QuickAddModal() {
  const {
    theme,
    accounts,
    categories,
    quickAddVisible,
    editingTx,
    closeQuickAdd,
    refreshAll,
  } = useApp();

  const [type, setType] = useState<TransactionType>('expense');
  const [expr, setExpr] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayDate());
  const [accountId, setAccountId] = useState<number>(0);
  const [toAccountId, setToAccountId] = useState<number>(0);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === (type === 'income' ? 'income' : 'expense')),
    [categories, type]
  );

  useEffect(() => {
    if (!quickAddVisible) return;
    if (editingTx) {
      setType(editingTx.type);
      setExpr(String(editingTx.amount));
      setDate(editingTx.date);
      setAccountId(editingTx.account_id);
      setToAccountId(editingTx.to_account_id ?? accounts[1]?.id ?? accounts[0]?.id ?? 0);
      setCategoryId(editingTx.category_id);
      setNote(editingTx.note || '');
    } else {
      setType('expense');
      setExpr('');
      setDate(getTodayDate());
      setAccountId(accounts[0]?.id ?? 0);
      setToAccountId(accounts[1]?.id ?? accounts[0]?.id ?? 0);
      const firstExp = categories.find((c) => c.type === 'expense');
      setCategoryId(firstExp?.id ?? null);
      setNote('');
    }
  }, [quickAddVisible, editingTx, accounts, categories]);

  const handleSwitchType = (next: TransactionType) => {
    Haptics.selectionAsync().catch(() => {});
    setType(next);
    if (next !== 'transfer') {
      const first = categories.find((c) => c.type === next);
      setCategoryId(first?.id ?? null);
    }
  };

  const handleKey = (key: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (key === 'C') {
      setExpr('');
      return;
    }
    if (key === '⌫') {
      setExpr((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '=') {
      const val = evaluateSimpleExpression(expr);
      if (val !== null && val >= 0) setExpr(String(val));
      return;
    }
    setExpr((prev) => {
      if ((key === '+' || key === '-') && (!prev || prev.endsWith('+') || prev.endsWith('-'))) {
        return prev;
      }
      if (prev.length >= 16) return prev;
      return prev + key;
    });
  };

  const setRelativeDay = (offsetDays: number) => {
    Haptics.selectionAsync().catch(() => {});
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setDate(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    );
  };

  const handleSave = async () => {
    const amount = evaluateSimpleExpression(expr);
    if (!amount || amount <= 0) {
      Alert.alert('請輸入金額', '金額必須大於 0');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      Alert.alert('日期格式錯誤', '請輸入 YYYY-MM-DD 格式');
      return;
    }
    if (!accountId) {
      Alert.alert('請選擇帳戶', '請先建立至少一個帳戶');
      return;
    }
    try {
      setSaving(true);
      await saveTransaction({
        id: editingTx?.id,
        type,
        amount,
        date,
        account_id: accountId,
        to_account_id: type === 'transfer' ? toAccountId : null,
        category_id: type === 'transfer' ? null : categoryId,
        note,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await refreshAll();
      closeQuickAdd();
    } catch (err: any) {
      Alert.alert('儲存失敗', err?.message || '無法儲存交易');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!editingTx) return;
    Alert.alert('刪除交易', '確定要刪除這筆紀錄嗎？刪除後帳戶餘額會自動重新計算。', [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(editingTx.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
          await refreshAll();
          closeQuickAdd();
        },
      },
    ]);
  };

  const previewAmount = evaluateSimpleExpression(expr);
  const accentColor =
    type === 'income' ? theme.income : type === 'transfer' ? theme.transfer : theme.expense;

  return (
    <Modal visible={quickAddVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={closeQuickAdd}>
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={closeQuickAdd} hitSlop={12}>
            <Ionicons name="close" size={26} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {editingTx ? '編輯紀錄' : '快速記帳'}
          </Text>
          {editingTx ? (
            <Pressable onPress={handleDelete} hitSlop={12}>
              <Ionicons name="trash-outline" size={22} color={theme.danger} />
            </Pressable>
          ) : (
            <View style={{ width: 24 }} />
          )}
        </View>

        {/* Type switcher */}
        <View style={[styles.segment, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          {(
            [
              { key: 'expense', label: '支出', color: theme.expense },
              { key: 'income', label: '收入', color: theme.income },
              { key: 'transfer', label: '轉帳', color: theme.transfer },
            ] as const
          ).map((item) => {
            const active = type === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => handleSwitchType(item.key)}
                style={[styles.segBtn, active && { backgroundColor: item.color }]}
              >
                <Text style={[styles.segText, { color: active ? '#FFF' : theme.textMuted }]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Amount Display */}
        <View style={[styles.amountBox, { backgroundColor: theme.card, borderColor: accentColor + '55' }]}>
          <Text style={[styles.amountPrefix, { color: accentColor }]}>NT$</Text>
          <Text style={[styles.amountText, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
            {expr || '0'}
          </Text>
          {expr.includes('+') || expr.includes('-') ? (
            <Text style={[styles.calcPreview, { color: theme.textMuted }]}>
              = {previewAmount ?? 0}
            </Text>
          ) : null}
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Categories (hidden for transfer) */}
          {type !== 'transfer' ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>選擇分類</Text>
              <View style={styles.catGrid}>
                {filteredCategories.map((c) => {
                  const selected = c.id === categoryId;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setCategoryId(c.id);
                      }}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: selected ? c.color + '30' : theme.card,
                          borderColor: selected ? c.color : theme.cardBorder,
                        },
                      ]}
                    >
                      <Text style={styles.catEmoji}>{c.icon}</Text>
                      <Text
                        style={[styles.catName, { color: selected ? theme.text : theme.textMuted }]}
                        numberOfLines={1}
                      >
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Accounts */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
              {type === 'transfer' ? '轉出帳戶' : '帳戶'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.accRow}>
              {accounts.map((a) => {
                const selected = a.id === accountId;
                return (
                  <Pressable
                    key={a.id}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setAccountId(a.id);
                    }}
                    style={[
                      styles.accChip,
                      {
                        backgroundColor: selected ? theme.primarySoft : theme.card,
                        borderColor: selected ? theme.primary : theme.cardBorder,
                      },
                    ]}
                  >
                    <Text>{a.icon}</Text>
                    <Text style={[styles.accName, { color: theme.text }]}>{a.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {type === 'transfer' ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>轉入帳戶</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.accRow}>
                {accounts.map((a) => {
                  const selected = a.id === toAccountId;
                  return (
                    <Pressable
                      key={a.id}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setToAccountId(a.id);
                      }}
                      style={[
                        styles.accChip,
                        {
                          backgroundColor: selected ? theme.transferSoft : theme.card,
                          borderColor: selected ? theme.transfer : theme.cardBorder,
                        },
                      ]}
                    >
                      <Text>{a.icon}</Text>
                      <Text style={[styles.accName, { color: theme.text }]}>{a.name}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {/* Date & Note */}
          <View style={styles.rowInputs}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>日期</Text>
              <View style={styles.dateRow}>
                <TextInput
                  value={date}
                  onChangeText={setDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.textSubtle}
                  style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder, flex: 1 }]}
                />
                <Pressable onPress={() => setRelativeDay(0)} style={[styles.dayTag, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                  <Text style={{ color: theme.text, fontSize: 12, fontWeight: '600' }}>今天</Text>
                </Pressable>
                <Pressable onPress={() => setRelativeDay(-1)} style={[styles.dayTag, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                  <Text style={{ color: theme.text, fontSize: 12, fontWeight: '600' }}>昨天</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>備註（選填）</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="例如：午餐便當、信用卡繳費..."
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]}
            />
          </View>
        </ScrollView>

        {/* Built-in Calculator Keypad + Submit */}
        <View style={[styles.keypadWrap, { backgroundColor: theme.bgElevated, borderTopColor: theme.divider }]}>
          <View style={styles.keypad}>
            {KEYPAD.map((row, rIdx) => (
              <View key={rIdx} style={styles.keyRow}>
                {row.map((k) => {
                  const isOp = ['+', '-', '⌫', 'C', '='].includes(k);
                  return (
                    <Pressable
                      key={k}
                      onPress={() => handleKey(k)}
                      style={({ pressed }) => [
                        styles.keyBtn,
                        {
                          backgroundColor: isOp ? theme.primarySoft : theme.card,
                          opacity: pressed ? 0.65 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.keyText, { color: isOp ? theme.primary : theme.text }]}>
                        {k}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <Pressable onPress={handleSave} disabled={saving} style={{ marginTop: 8 }}>
            <LinearGradient
              colors={theme.fabGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveBtn}
            >
              <Text style={styles.saveText}>{saving ? '儲存中...' : editingTx ? '更新紀錄' : '儲存記帳'}</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  segment: {
    flexDirection: 'row',
    marginHorizontal: 18,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  segText: { fontSize: 14, fontWeight: '700' },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginHorizontal: 18,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    gap: 8,
  },
  amountPrefix: { fontSize: 18, fontWeight: '800' },
  amountText: { fontSize: 32, fontWeight: '900', flex: 1, textAlign: 'right' },
  calcPreview: { fontSize: 14, fontWeight: '700' },
  scroll: { flex: 1, marginTop: 8 },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 14, gap: 14 },
  section: { gap: 8 },
  sectionLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  catEmoji: { fontSize: 16 },
  catName: { fontSize: 13, fontWeight: '600' },
  accRow: { gap: 8 },
  accChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  accName: { fontSize: 13, fontWeight: '700' },
  rowInputs: { flexDirection: 'row', gap: 8 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dayTag: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  keypadWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
    borderTopWidth: 1,
  },
  keypad: { gap: 6 },
  keyRow: { flexDirection: 'row', gap: 6 },
  keyBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontSize: 18, fontWeight: '800' },
  saveBtn: {
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: { color: '#FFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
});
