/** Kiểm tra dữ liệu hộp thoại "Thêm việc" (FR-32). Hàm thuần (A3), "hôm nay" là tham số. */
import { addDays, compareLocalDates, formatDisplayDate, isValidLocalDate } from './local-date';
import { countCharacters, normalizeText, type FieldResult } from './plant-form';

export const TASK_TITLE_MAX_LENGTH = 100;
/** Ngày muộn nhất = hôm nay + 365 (tính cả hai đầu). */
export const TASK_DATE_FUTURE_DAYS = 365;

/** Tên việc: 1-100 ký tự sau khi chuẩn hoá (đếm như tên cây). */
export function validateTaskTitle(raw: string): FieldResult<string> {
  const value = normalizeText(raw);
  const length = countCharacters(value);
  if (length < 1 || length > TASK_TITLE_MAX_LENGTH) {
    return { ok: false, error: `Tên việc cần từ 1 đến ${TASK_TITLE_MAX_LENGTH} ký tự.` };
  }
  return { ok: true, value };
}

export function taskDateBounds(today: string): { min: string; max: string } {
  return { min: today, max: addDays(today, TASK_DATE_FUTURE_DAYS) };
}

/** Ngày của việc: bắt buộc, là ngày có thật, trong [hôm nay, hôm nay + 365]. */
export function validateTaskDate(raw: string, today: string): FieldResult<string> {
  const value = raw.trim();
  const { min, max } = taskDateBounds(today);
  if (
    !isValidLocalDate(value) ||
    compareLocalDates(value, min) < 0 ||
    compareLocalDates(value, max) > 0
  ) {
    return {
      ok: false,
      error: `Ngày cần từ ${formatDisplayDate(min)} đến ${formatDisplayDate(max)}.`,
    };
  }
  return { ok: true, value };
}
