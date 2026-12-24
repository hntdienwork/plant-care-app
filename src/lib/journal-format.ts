/** Chữ hiển thị của nhật ký (T7). */
import { formatDisplayDate } from '../domain/local-date';

export const UNKNOWN_STAGE = 'Không rõ giai đoạn';
export const PHOTO_BROKEN_NOTE = 'Không hiển thị được ảnh này.';

/** Số cm với dấu phẩy thập phân, vd 12.5 thành "12,5". */
export function heightNumberText(heightCm: number): string {
  return String(heightCm).replace('.', ',');
}

/** FR-26: vd "Ảnh nhật ký ngày 07/12/2026, 1 trên 3" (`index` từ 0). */
export function journalPhotoAlt(date: string, index: number, total: number): string {
  return `Ảnh nhật ký ngày ${formatDisplayDate(date)}, ${index + 1} trên ${total}`;
}
