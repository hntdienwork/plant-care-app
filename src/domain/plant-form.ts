/**
 * Kiểm tra dữ liệu form "cây của tôi" (FR-11, FR-38, FR-45). Hàm thuần (A3), "hôm nay" là tham số.
 * Đếm ký tự (Q18): chuẩn hoá Unicode NFC, bỏ khoảng trắng đầu/cuối, đếm theo code point.
 */
import { addDays, compareLocalDates, formatDisplayDate, isValidLocalDate } from './local-date';

export const NAME_MAX_LENGTH = 50;
export const LOCATION_MAX_LENGTH = 50;
export const END_NOTE_MAX_LENGTH = 100;
/** Ngày bắt đầu sớm nhất = hôm nay - 365 ngày, muộn nhất = hôm nay + 30 ngày (tính cả hai đầu). */
export const START_DATE_PAST_DAYS = 365;
export const START_DATE_FUTURE_DAYS = 30;

export type FieldResult<T> = { ok: true; value: T } | { ok: false; error: string };

/** NFC rồi bỏ khoảng trắng đầu/cuối. */
export function normalizeText(raw: string): string {
  return raw.normalize('NFC').trim();
}

/** Số ký tự theo code point (sau khi đã chuẩn hoá). */
export function countCharacters(text: string): number {
  return [...text].length;
}

/** Tên cây: 1-50 ký tự sau khi chuẩn hoá. Giá trị lưu là chuỗi đã chuẩn hoá. */
export function validatePlantName(raw: string): FieldResult<string> {
  const value = normalizeText(raw);
  const length = countCharacters(value);
  if (length < 1 || length > NAME_MAX_LENGTH) {
    return { ok: false, error: `Tên cây cần từ 1 đến ${NAME_MAX_LENGTH} ký tự.` };
  }
  return { ok: true, value };
}

/** Vị trí: tuỳ chọn, 0-50 ký tự. Trống (hoặc toàn khoảng trắng) lưu null (Q13). */
export function validateLocation(raw: string): FieldResult<string | null> {
  const value = normalizeText(raw);
  if (countCharacters(value) > LOCATION_MAX_LENGTH) {
    return { ok: false, error: `Vị trí tối đa ${LOCATION_MAX_LENGTH} ký tự.` };
  }
  return { ok: true, value: value === '' ? null : value };
}

/** Ghi chú khi kết thúc với lý do "Khác": tuỳ chọn, 0-100 ký tự. Trống lưu null. */
export function validateEndNote(raw: string): FieldResult<string | null> {
  const value = normalizeText(raw);
  if (countCharacters(value) > END_NOTE_MAX_LENGTH) {
    return { ok: false, error: `Ghi chú tối đa ${END_NOTE_MAX_LENGTH} ký tự.` };
  }
  return { ok: true, value: value === '' ? null : value };
}

/** Khoảng ngày bắt đầu hợp lệ (tính cả hai đầu). */
export function startDateBounds(today: string): { min: string; max: string } {
  return {
    min: addDays(today, -START_DATE_PAST_DAYS),
    max: addDays(today, START_DATE_FUTURE_DAYS),
  };
}

/** Ngày bắt đầu: bắt buộc, là ngày có thật, trong [hôm nay - 365, hôm nay + 30]. */
export function validateStartDate(raw: string, today: string): FieldResult<string> {
  const value = raw.trim();
  if (value === '' || !isValidLocalDate(value)) {
    return { ok: false, error: 'Vui lòng chọn ngày bắt đầu.' };
  }
  const { min, max } = startDateBounds(today);
  if (compareLocalDates(value, min) < 0) {
    return { ok: false, error: `Ngày bắt đầu không được trước ${formatDisplayDate(min)}.` };
  }
  if (compareLocalDates(value, max) > 0) {
    return { ok: false, error: `Ngày bắt đầu không được sau ${formatDisplayDate(max)}.` };
  }
  return { ok: true, value };
}
