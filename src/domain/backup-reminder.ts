/**
 * Điều kiện nhắc sao lưu ở trang Hôm nay (T8, FR-21, FR-22).
 * Hàm thuần (A3): ngày là "YYYY-MM-DD" theo giờ thiết bị, "hôm nay" là tham số.
 */
import { diffDays } from './local-date';

/** Quá số ngày này kể từ lần sao lưu gần nhất thì nhắc (ngày 14 chưa, ngày 15 nhắc). */
const REMIND_AFTER_DAYS = 14;
/** Tắt ngày D thì nhắc lại từ ngày D + 7. */
const SNOOZE_DAYS = 7;

export type BackupReminder = { kind: 'never' } | { kind: 'old'; days: number };

/** Số ngày từ `date` tới hôm nay. Mốc nằm sau hôm nay quá 1 ngày (đồng hồ từng sai) thì coi như không có. */
function daysSince(date: string | null, today: string): number | null {
  if (date === null) return null;
  const days = diffDays(date, today);
  return days < -1 ? null : days;
}

export function backupReminder(input: {
  /** Số cây, mọi trạng thái. */
  plantCount: number;
  lastBackupOn: string | null;
  dismissedOn: string | null;
  today: string;
}): BackupReminder | null {
  const { plantCount, lastBackupOn, dismissedOn, today } = input;
  if (plantCount === 0) return null;
  const sinceDismissed = daysSince(dismissedOn, today);
  if (sinceDismissed !== null && sinceDismissed < SNOOZE_DAYS) return null;
  const sinceBackup = daysSince(lastBackupOn, today);
  if (sinceBackup === null) return { kind: 'never' };
  return sinceBackup > REMIND_AFTER_DAYS ? { kind: 'old', days: sinceBackup } : null;
}
