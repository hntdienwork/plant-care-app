/**
 * R11: đổi dữ liệu dạng khoảng và dữ liệu mâu thuẫn giữa các nguồn thành tần suất / thời lượng cho lịch.
 * Hàm thuần (A3): không import React/Dexie/repository/content-runtime, không gọi new Date()/Date.now().
 * Dùng kiểu cấu trúc riêng: `Measure['values']` của schema nội dung gán thẳng được vào.
 */

export interface MeasureValueLike {
  readonly min: number;
  readonly max: number;
  readonly unit: string;
}

const EPSILON = 1e-9;
const DAYS_PER_WEEK = 7;

export interface ScheduleInterval {
  /** Khoảng cách (ngày) ngắn nhất giữa hai lần theo mọi nguồn, có thể là số thập phân. */
  exactDays: number;
  /** Số ngày nguyên (>= 1) dùng cho việc lặp theo ngày: làm tròn xuống, không bao giờ dài hơn nguồn. */
  scheduleDays: number;
  /** true khi nguồn nói "nhiều lần mỗi ngày" (exactDays < 1) mà lịch chỉ hẹn được mỗi ngày một việc. */
  multiPerDay: boolean;
}

export interface DurationBounds {
  /** Số ngày nguyên nhỏ nhất (làm tròn xuống). */
  minDays: number;
  /** Số ngày nguyên lớn nhất (làm tròn lên). */
  maxDays: number;
}

function assertValues(
  values: readonly MeasureValueLike[],
  units: readonly string[],
  positive: boolean,
): void {
  if (!Array.isArray(values) || values.length === 0) {
    throw new RangeError('values phải là mảng có ít nhất 1 phần tử');
  }
  for (const value of values) {
    if (!Number.isFinite(value.min) || !Number.isFinite(value.max)) {
      throw new RangeError('min/max phải là số hữu hạn');
    }
    if (value.min < 0 || value.max < 0) throw new RangeError('min/max không được âm');
    if (positive && (value.min <= 0 || value.max <= 0)) {
      throw new RangeError('min/max phải lớn hơn 0');
    }
    if (value.min > value.max) throw new RangeError('min không được lớn hơn max');
    if (!units.includes(value.unit)) {
      throw new RangeError(`unit "${value.unit}" không thuộc nhóm hợp lệ: ${units.join(', ')}`);
    }
  }
}

/** Khoảng cách ngày giữa hai lần ứng với một đầu của khoảng. */
function intervalDays(unit: string, amount: number): number {
  if (unit === 'days-between') return amount;
  if (unit === 'times-per-day') return 1 / amount;
  return DAYS_PER_WEEK / amount; // times-per-week
}

/**
 * R11 tần suất: lấy khoảng cách NGẮN NHẤT giữa hai lần qua mọi value (đầu ngắn của mỗi khoảng).
 * Kết quả không phụ thuộc thứ tự value và không sửa mảng đầu vào.
 */
export function resolveScheduleInterval(values: readonly MeasureValueLike[]): ScheduleInterval {
  assertValues(values, ['times-per-day', 'times-per-week', 'days-between'], true);
  let exactDays = Infinity;
  for (const value of values) {
    // days-between: đầu ngắn là min. times-per-*: đầu ngắn ứng với max (làm nhiều lần nhất).
    const shortEnd = value.unit === 'days-between' ? value.min : value.max;
    exactDays = Math.min(exactDays, intervalDays(value.unit, shortEnd));
  }
  return {
    exactDays,
    scheduleDays: Math.max(1, Math.floor(exactDays + EPSILON)),
    multiPerDay: exactDays < 1,
  };
}

function toDays(unit: string, amount: number): number {
  return unit === 'week' ? amount * DAYS_PER_WEEK : amount;
}

/**
 * R11 thời lượng: min nhỏ nhất và max lớn nhất qua mọi value, đổi ra ngày (1 tuần = 7 ngày).
 * Phần lẻ làm tròn ra phía rộng hơn: minDays xuống, maxDays lên.
 */
export function resolveDurationBounds(values: readonly MeasureValueLike[]): DurationBounds {
  assertValues(values, ['day', 'week'], false);
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    min = Math.min(min, toDays(value.unit, value.min));
    max = Math.max(max, toDays(value.unit, value.max));
  }
  // `+ 0` đổi -0 (ceil của số âm rất nhỏ) thành 0.
  return { minDays: Math.floor(min + EPSILON) + 0, maxDays: Math.ceil(max - EPSILON) + 0 };
}

const FREQUENCY_UNITS = ['times-per-day', 'times-per-week', 'days-between'];
const DURATION_UNITS = ['day', 'week'];
/** Làm tròn để so sánh số thực (14 day và 2 week phải bằng nhau). */
const key = (n: number): string => (Math.round(n * 1e9) / 1e9).toString();

/**
 * Có mâu thuẫn giữa các nguồn hay không: sau khi quy đổi về đơn vị chuẩn có >= 2 giá trị khác nhau.
 * duration về ngày; frequency về khoảng cách ngày ở cả hai đầu khoảng. Các dimension còn lại so min/max/unit.
 * @throws RangeError khi trộn dimension hoặc dữ liệu không hợp lệ.
 */
export function isConflicting(values: readonly MeasureValueLike[]): boolean {
  if (!Array.isArray(values) || values.length === 0) {
    throw new RangeError('values phải là mảng có ít nhất 1 phần tử');
  }
  for (const value of values) {
    if (!Number.isFinite(value.min) || !Number.isFinite(value.max) || value.min > value.max) {
      throw new RangeError('min/max không hợp lệ');
    }
  }
  const kind = (unit: string) =>
    FREQUENCY_UNITS.includes(unit)
      ? 'frequency'
      : DURATION_UNITS.includes(unit)
        ? 'duration'
        : unit;
  const first = values[0]!;
  if (values.some((v) => kind(v.unit) !== kind(first.unit))) {
    throw new RangeError('các value phải cùng dimension');
  }

  const signatures = new Set<string>();
  for (const value of values) {
    let a: number;
    let b: number;
    if (FREQUENCY_UNITS.includes(value.unit)) {
      if (value.min <= 0) throw new RangeError('tần suất phải lớn hơn 0');
      const x = intervalDays(value.unit, value.min);
      const y = intervalDays(value.unit, value.max);
      a = Math.min(x, y);
      b = Math.max(x, y);
    } else if (DURATION_UNITS.includes(value.unit)) {
      a = toDays(value.unit, value.min);
      b = toDays(value.unit, value.max);
    } else {
      a = value.min;
      b = value.max;
    }
    signatures.add(`${key(a)}|${key(b)}`);
  }
  return signatures.size >= 2;
}
