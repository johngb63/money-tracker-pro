export function formatCurrency(amount: number, showSign = false): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('zh-TW', {
    minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  if (amount < 0) return `-NT$${formatted}`;
  if (showSign && amount > 0) return `+NT$${formatted}`;
  return `NT$${formatted}`;
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function getTodayDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${y} 年 ${m} 月`;
}

export function formatShortMonth(month: string): string {
  const [, m] = month.split('-').map(Number);
  return `${m}月`;
}

export function formatDateHeader(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  return `${m}/${d}（週${weekdays[dt.getDay()]}）`;
}

/** 安全計算簡易四則加減算式（用於快速記帳計算機鍵盤） */
export function evaluateSimpleExpression(expr: string): number | null {
  const cleaned = expr.replace(/[^0-9.+\-]/g, '');
  if (!cleaned) return null;
  const tokens = cleaned.match(/[+\-]?[0-9]*\.?[0-9]+/g);
  if (!tokens) return null;
  let total = 0;
  for (const tk of tokens) {
    const num = parseFloat(tk);
    if (Number.isNaN(num)) return null;
    total += num;
  }
  return Math.round(total * 100) / 100;
}
