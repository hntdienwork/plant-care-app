import { useEffect } from 'react';
import { useDataRefresh } from '../features/backup/data-refresh-context';
import { useSchedule } from '../features/schedule/schedule-context';

/** Chuyển thông báo của lần dựng lại giao diện (khôi phục dữ liệu) sang vùng thông báo chung. */
export function RefreshNotice() {
  const { store } = useSchedule();
  const { notice, clearNotice } = useDataRefresh();

  useEffect(() => {
    if (notice === null) return;
    // Chờ vùng thông báo có trong DOM rồi mới thêm chữ, để trình đọc màn hình đọc được.
    const timer = setTimeout(() => {
      store.notify(notice);
      clearNotice();
      // Phần tử đang giữ focus đã mất cùng giao diện cũ.
      if (document.activeElement === null || document.activeElement === document.body) {
        document.querySelector('main')?.focus({ preventScroll: true });
      }
    });
    return () => clearTimeout(timer);
  }, [notice, clearNotice, store]);

  return null;
}
