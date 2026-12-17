import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/context/AppContext';
import { formatMonthLabel, shiftMonth } from '@/utils/format';

export function MonthSwitcher() {
  const { theme, month, setMonth } = useApp();

  const onShift = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    setMonth(shiftMonth(month, delta));
  };

  return (
    <View style={[styles.wrap, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      <Pressable onPress={() => onShift(-1)} style={styles.btn} hitSlop={10}>
        <Ionicons name="chevron-back" size={18} color={theme.text} />
      </Pressable>
      <Text style={[styles.label, { color: theme.text }]}>{formatMonthLabel(month)}</Text>
      <Pressable onPress={() => onShift(1)} style={styles.btn} hitSlop={10}>
        <Ionicons name="chevron-forward" size={18} color={theme.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    minWidth: 152,
  },
  btn: {
    padding: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
