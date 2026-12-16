import { localDateFromParts } from '../domain/local-date';

/**
 * "Hôm nay" theo lịch của múi giờ thiết bị (FR-1 của T5), dạng "YYYY-MM-DD".
 * Đây là chỗ duy nhất của tính năng "Cây của tôi" đọc đồng hồ máy. Logic thuần nhận kết quả làm tham số.
 */
export function todayLocalDate(now: Date = new Date()): string {
  return localDateFromParts(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** Thời điểm hiện tại dạng ISO (vd ghi `welcomeSeenAt`). */
export function nowIsoString(now: Date = new Date()): string {
  return now.toISOString();
}
