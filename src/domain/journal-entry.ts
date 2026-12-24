/**
 * Quy tắc của mục nhật ký (T7, F08): kiểm form và tính giai đoạn theo ngày. Hàm thuần (A3), "hôm nay" là tham số.
 */
import { compareLocalDates, formatDisplayDate, isValidLocalDate } from './local-date';
import { countCharacters, normalizeText, type FieldResult } from './plant-form';

export const JOURNAL_NOTE_MAX_LENGTH = 2000;
export const JOURNAL_HEIGHT_MAX_CM = 1000;
export const JOURNAL_MAX_PHOTOS = 5;
/** Ngày sớm nhất ghi được (Q8): chặn gõ nhầm năm. */
export const JOURNAL_MIN_DATE = '2000-01-01';

/** FR-5: CRLF thành một ký tự xuống dòng, chuẩn hoá NFC, bỏ khoảng trắng đầu/cuối, giữ xuống dòng ở giữa. */
export function normalizeNote(raw: string): string {
  return normalizeText(raw.replace(/\r\n?/g, '\n'));
}

/** Số ký tự của ghi chú sẽ lưu, theo code point. */
export function noteLength(raw: string): number {
  return countCharacters(normalizeNote(raw));
}

export function validateNote(raw: string): FieldResult<string> {
  const value = normalizeNote(raw);
  if (countCharacters(value) > JOURNAL_NOTE_MAX_LENGTH) {
    return { ok: false, error: `Ghi chú tối đa ${JOURNAL_NOTE_MAX_LENGTH} ký tự.` };
  }
  return { ok: true, value };
}

/** Chiều cao (tuỳ chọn, trống là null): 0-1000 cm, tối đa 1 chữ số thập phân, nhận dấu phẩy và dấu chấm (Q11). */
export function validateHeight(raw: string): FieldResult<number | null> {
  const text = raw.trim();
  if (text === '') return { ok: true, value: null };
  const value = /^\d+([.,]\d)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
  if (!(value <= JOURNAL_HEIGHT_MAX_CM)) {
    return {
      ok: false,
      error: `Chiều cao cần từ 0 đến ${JOURNAL_HEIGHT_MAX_CM} cm, tối đa 1 chữ số thập phân.`,
    };
  }
  return { ok: true, value };
}

/**
 * Ngày của mục: từ 01/01/2000 tới hôm nay (tính cả hai đầu). `originalDate` là ngày đang lưu khi sửa: giữ nguyên
 * thì luôn hợp lệ, kể cả khi nằm sau hôm nay do đổi múi giờ (FR-7).
 */
export function validateJournalDate(
  raw: string,
  today: string,
  originalDate?: string,
): FieldResult<string> {
  const value = raw.trim();
  if (!isValidLocalDate(value)) return { ok: false, error: 'Vui lòng chọn ngày.' };
  if (value === originalDate) return { ok: true, value };
  if (compareLocalDates(value, today) > 0) {
    return { ok: false, error: 'Ngày không được ở tương lai.' };
  }
  if (compareLocalDates(value, JOURNAL_MIN_DATE) < 0) {
    return {
      ok: false,
      error: `Ngày không được trước ${formatDisplayDate(JOURNAL_MIN_DATE)}.`,
    };
  }
  return { ok: true, value };
}

export const JOURNAL_CONTENT_REQUIRED = 'Hãy viết ghi chú hoặc thêm ít nhất một ảnh.';

/** FR-6: phải có ghi chú hoặc ảnh. Chỉ có chiều cao thì chưa đủ (Q10). */
export function hasJournalContent(rawNote: string, photoCount: number): boolean {
  return photoCount > 0 || normalizeNote(rawNote) !== '';
}

/**
 * FR-17: giai đoạn của cây vào ngày `date`, null khi không xác định được.
 * Không dựa vào `exitedOn`, nên hai dòng StageHistory trùng đang mở vẫn cho kết quả đúng (Q4).
 */
export function stageKeyOnDate(
  plant: { readonly currentStageKey: string; readonly stageEnteredOn: string },
  history: readonly {
    readonly stageKey: string;
    readonly enteredOn: string;
    readonly createdAt: string;
  }[],
  date: string,
): string | null {
  if (compareLocalDates(date, plant.stageEnteredOn) >= 0) return plant.currentStageKey;
  let best: (typeof history)[number] | null = null;
  for (const row of history) {
    if (compareLocalDates(row.enteredOn, date) > 0) continue;
    const order = best ? compareLocalDates(row.enteredOn, best.enteredOn) : 1;
    if (order > 0 || (order === 0 && best !== null && row.createdAt >= best.createdAt)) best = row;
  }
  return best?.stageKey ?? null;
}
