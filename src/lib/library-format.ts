/**
 * Định dạng hiển thị dùng chung cho thư viện cây (FR-5, FR-6, FR-8, FR-9).
 * Các nhãn ở đây là nhãn của app (phân loại, đơn vị), không phải thông tin về cây.
 */
import type { Plant } from '../content/index.ts';

export interface ValueLike {
  readonly min: number;
  readonly max: number;
  readonly unit: string;
}

/** FR-6: nhãn đơn vị. `days-between` và `count` có cách hiển thị riêng (xem `formatValue`). */
export const UNIT_LABELS: Readonly<Record<string, string>> = {
  day: 'ngày',
  week: 'tuần',
  'times-per-day': 'lần/ngày',
  'times-per-week': 'lần/tuần',
  cm: 'cm',
  'hours-per-day': 'giờ/ngày',
  g: 'g',
  ml: 'ml',
  'g-per-l': 'g/lít',
  'ml-per-l': 'ml/lít',
  celsius: '°C',
};

/** Số kiểu Việt Nam: dấu phẩy thập phân, không nhóm hàng nghìn. */
export function formatNumber(n: number): string {
  return String(n).replace('.', ',');
}

/** "25–30" (gạch nối ngắn U+2013, không khoảng trắng) hoặc "30" khi min = max. */
function formatAmount(value: ValueLike): string {
  return value.min === value.max
    ? formatNumber(value.min)
    : `${formatNumber(value.min)}–${formatNumber(value.max)}`;
}

/**
 * FR-5/FR-6: một value `{min, max, unit}` thành chữ, vd "25–30 ngày", "2 tuần", "cách 2–3 ngày một lần".
 * Không đổi đơn vị. Unit lạ: số kèm mã unit gốc, không ném lỗi.
 */
export function formatValue(value: ValueLike): string {
  const amount = formatAmount(value);
  if (value.unit === 'days-between') return `cách ${amount} ngày một lần`;
  if (value.unit === 'count') return amount;
  const label = UNIT_LABELS[value.unit] ?? value.unit;
  return `${amount} ${label}`;
}

/** FR-8: nhãn độ khó. */
export const DIFFICULTY_LABELS: Readonly<Record<Plant['difficulty'], string>> = {
  1: 'Dễ',
  2: 'Trung bình',
  3: 'Khó',
};

/** "Dễ (1/3)". */
export function formatDifficulty(difficulty: Plant['difficulty']): string {
  return `${DIFFICULTY_LABELS[difficulty] ?? String(difficulty)} (${difficulty}/3)`;
}

/** FR-8: nhãn nhóm cây. */
export const GROUP_LABELS: Readonly<Record<Plant['group'], string>> = {
  leafy: 'Rau ăn lá',
  herb: 'Gia vị',
  fruiting: 'Rau ăn quả',
};

/** FR-8: nhãn nhu cầu nắng. */
export const LIGHT_LEVEL_LABELS: Readonly<Record<Plant['light']['level'], string>> = {
  'full-sun': 'Nắng đầy đủ',
  'part-shade': 'Nắng một phần',
  shade: 'Ưa bóng râm',
};

/**
 * FR-9: "YYYY-MM-DD" thành "DD/MM/YYYY" bằng xử lý chuỗi (không qua Date) nên không lệch ngày
 * theo múi giờ. Chuỗi không đúng dạng thì trả nguyên văn.
 */
export function formatAccessDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}
