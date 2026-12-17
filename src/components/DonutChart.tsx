import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { CategoryExpenseStat } from '@/types';
import { AppTheme } from '@/theme';
import { formatCurrency } from '@/utils/format';

interface Props {
  data: CategoryExpenseStat[];
  theme: AppTheme;
  size?: number;
}

export function DonutChart({ data, theme, size = 196 }: Props) {
  const total = data.reduce((sum, item) => sum + item.total, 0);
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  if (!data.length || total <= 0) {
    return (
      <View style={[styles.empty, { height: size }]}>
        <Text style={{ color: theme.textMuted, fontSize: 14 }}>本月尚無支出紀錄</Text>
      </View>
    );
  }

  let cumulative = 0;

  return (
    <View style={styles.container}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${center}, ${center}`}>
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={theme.divider}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {data.map((item) => {
              const fraction = item.total / total;
              const segmentLength = Math.max(fraction * circumference - 3, 2);
              const dashOffset = -cumulative * circumference;
              cumulative += fraction;
              return (
                <Circle
                  key={item.category_id}
                  cx={center}
                  cy={center}
                  r={radius}
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${segmentLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  fill="none"
                />
              );
            })}
          </G>
        </Svg>
        <View style={styles.centerText}>
          <Text style={[styles.centerLabel, { color: theme.textMuted }]}>本月支出</Text>
          <Text style={[styles.centerAmount, { color: theme.text }]} numberOfLines={1}>
            {formatCurrency(total)}
          </Text>
        </View>
      </View>

      <View style={styles.legendList}>
        {data.map((item) => {
          const pct = Math.round((item.total / total) * 1000) / 10;
          return (
            <View key={item.category_id} style={styles.legendRow}>
              <View style={styles.legendLeft}>
                <View style={[styles.dot, { backgroundColor: item.color }]} />
                <Text style={[styles.legendIcon]}>{item.icon}</Text>
                <Text style={[styles.legendName, { color: theme.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
              </View>
              <View style={styles.legendRight}>
                <Text style={[styles.legendAmount, { color: theme.text }]}>
                  {formatCurrency(item.total)}
                </Text>
                <Text style={[styles.legendPct, { color: theme.textMuted }]}>{pct}%</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 18,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    position: 'absolute',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  centerLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  centerAmount: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  legendList: {
    width: '100%',
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendIcon: {
    fontSize: 15,
  },
  legendName: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  legendRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  legendPct: {
    fontSize: 12,
    fontWeight: '600',
    width: 44,
    textAlign: 'right',
  },
});
