import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { MonthlyTrendPoint } from '@/types';
import { AppTheme } from '@/theme';
import { formatShortMonth } from '@/utils/format';

interface Props {
  data: MonthlyTrendPoint[];
  theme: AppTheme;
}

export function MonthlyTrendChart({ data, theme }: Props) {
  const width = 320;
  const height = 180;
  const padTop = 16;
  const padBottom = 28;
  const padLeft = 8;
  const padRight = 8;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(
    1000,
    ...data.flatMap((d) => [d.income, d.expense])
  );
  const groupW = chartW / Math.max(data.length, 1);
  const barW = Math.min(14, (groupW - 12) / 2);

  return (
    <View style={styles.wrap}>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: theme.income }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>收入</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: theme.expense }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>支出</Text>
        </View>
      </View>

      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#34D399" stopOpacity="1" />
            <Stop offset="100%" stopColor="#059669" stopOpacity="0.85" />
          </LinearGradient>
          <LinearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FB7185" stopOpacity="1" />
            <Stop offset="100%" stopColor="#E11D48" stopOpacity="0.85" />
          </LinearGradient>
        </Defs>

        {[0, 0.5, 1].map((ratio) => {
          const y = padTop + chartH * (1 - ratio);
          return (
            <Line
              key={ratio}
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke={theme.divider}
              strokeDasharray="4 4"
              strokeWidth={1}
            />
          );
        })}

        {data.map((d, i) => {
          const cx = padLeft + groupW * i + groupW / 2;
          const incH = Math.max((d.income / maxVal) * chartH, d.income > 0 ? 4 : 0);
          const expH = Math.max((d.expense / maxVal) * chartH, d.expense > 0 ? 4 : 0);
          return (
            <React.Fragment key={d.month}>
              <Rect
                x={cx - barW - 2}
                y={padTop + chartH - incH}
                width={barW}
                height={incH}
                rx={4}
                fill="url(#incGrad)"
              />
              <Rect
                x={cx + 2}
                y={padTop + chartH - expH}
                width={barW}
                height={expH}
                rx={4}
                fill="url(#expGrad)"
              />
              <SvgText
                x={cx}
                y={height - 8}
                fontSize={11}
                fontWeight="600"
                fill={theme.textMuted}
                textAnchor="middle"
              >
                {formatShortMonth(d.month)}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 14,
    marginBottom: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
