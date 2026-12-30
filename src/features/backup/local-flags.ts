/**
 * Hai giá trị nhỏ của riêng máy này, ở `localStorage` (T8). Không nằm trong file sao lưu.
 * `localStorage` có thể bị chặn hoặc ném lỗi: mọi hàm ở đây không bao giờ ném.
 */
import { createUuidGenerator, isLocalDate } from '../../data';

/** Đổi mỗi lần toàn bộ kho bị thay hoặc xoá, để tab khác biết mà dựng lại giao diện (FR-19). */
const DATA_MARK_KEY = 'vuon-nha:data-mark';
/** Ngày bấm "Để sau" ở banner nhắc sao lưu (FR-24). */
const DISMISSED_KEY = 'vuon-nha:backup-reminder-dismissed-on';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Trả false khi không ghi được. */
function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function readDataMark(): string | null {
  return read(DATA_MARK_KEY);
}

/** Báo cho các tab khác. Trả dấu hiệu mới, hoặc dấu hiệu đang có nếu không ghi được. */
export function changeDataMark(): string | null {
  const mark = createUuidGenerator()();
  return write(DATA_MARK_KEY, mark) ? mark : readDataMark();
}

/**
 * Khoá chung giữa các tab cho mỗi lần đụng tới cả kho lẫn dấu hiệu, để không tab nào thấy kho đã đổi mà dấu hiệu
 * chưa đổi. Trình duyệt không có Web Locks thì chạy luôn, chỉ còn hở vài mili giây.
 */
export function withDataLock<T>(task: () => Promise<T>): Promise<T> {
  const { locks } = navigator as { locks?: LockManager };
  return locks ? locks.request('vuon-nha:data', task) : task();
}

/** Dùng khi `localStorage` không ghi được: chỉ nhớ tới khi tải lại trang. */
let dismissedThisSession: string | null = null;

export function readReminderDismissedOn(): string | null {
  const stored = read(DISMISSED_KEY);
  return isLocalDate(stored) ? stored : dismissedThisSession;
}

export function dismissReminder(today: string): void {
  dismissedThisSession = write(DISMISSED_KEY, today) ? null : today;
}

export function clearReminderDismissal(): void {
  dismissedThisSession = null;
  try {
    localStorage.removeItem(DISMISSED_KEY);
  } catch {
    // Không đọc được thì cũng không có gì để xoá.
  }
}
