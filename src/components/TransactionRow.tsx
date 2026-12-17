import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Transaction } from '@/types';
import { AppTheme } from '@/theme';
import { formatCurrency } from '@/utils/format';

interface Props {
  tx: Transaction;
  theme: AppTheme;
  onPress: (tx: Transaction) => void;
}

export function TransactionRow({ tx, theme, onPress }: Props) {
  const isTransfer = tx.type === 'transfer';
  const isIncome = tx.type === 'income';

  const icon = isTransfer ? '🔄' : tx.category_icon || '📌';
  const badgeBg = isTransfer
    ? theme.transferSoft
    : (tx.category_color || theme.primary) + '26';
  const title = isTransfer
    ? `${tx.account_name || '帳戶'} → ${tx.to_account_name || '帳戶'}`
    : tx.category_name || '未分類';

  const subtitle = isTransfer
    ? tx.note || '帳戶內部轉帳'
    : `${tx.account_icon || ''} ${tx.account_name || ''}${tx.note ? ` · ${tx.note}` : ''}`;

  const amountColor = isTransfer
    ? theme.transfer
    : isIncome
    ? theme.income
    : theme.expense;

  const amountPrefix = isTransfer ? '' : isIncome ? '+' : '-';

  return (
    <Pressable
      onPress={() => onPress(tx)}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: badgeBg }]}>
        <Text style={styles.iconText}>{icon}</Text>
      </View>

      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      <View style={styles.right}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {amountPrefix}
          {formatCurrency(tx.amount)}
        </Text>
        <Text style={[styles.date, { color: theme.textSubtle }]}>{tx.date.slice(5)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 21,
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  sub: {
    fontSize: 12,
  },
  right: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    fontSize: 15,
    fontWeight: '800',
  },
  date: {
    fontSize: 11,
    fontWeight: '600',
  },
});
