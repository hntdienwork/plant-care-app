import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DataRefreshContext, type DataOperation, type DataRefresh } from './data-refresh-context';
import { readDataMark } from './local-flags';

const CHANGED_ELSEWHERE = 'Dữ liệu vừa được thay đổi ở tab khác.';

/**
 * Bọc toàn bộ giao diện đọc dữ liệu. Kho bị thay hoặc xoá, ở tab này hay tab khác, thì dựng lại từ đầu (đổi key),
 * nên không trang nào, form nào hay lịch việc nào còn giữ dữ liệu cũ (FR-16, FR-19).
 */
export function DataRefreshProvider({ children }: { children: ReactNode }) {
  const [epoch, setEpoch] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [operation, setOperation] = useState<DataOperation | null>(null);
  // Bấm hai lần liền nhau thì state chưa kịp đổi, nên chặn bằng ref.
  const runningRef = useRef(false);
  // Dấu hiệu ứng với dữ liệu đang hiện. Đọc trước khi các trang đọc kho nên không bỏ sót lần đổi nào.
  const [initialMark] = useState(readDataMark);
  const seenRef = useRef(initialMark);

  useEffect(() => {
    const check = () => {
      const mark = readDataMark();
      if (mark === null || mark === seenRef.current) return;
      seenRef.current = mark;
      setNotice(CHANGED_ELSEWHERE);
      setEpoch((current) => current + 1);
    };
    // Tab bị đóng băng ở nền có thể không nhận được sự kiện `storage`, nên so lại khi được mở lại.
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    window.addEventListener('storage', check);
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('storage', check);
      window.removeEventListener('pageshow', check);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const value = useMemo<DataRefresh>(
    () => ({
      notice,
      clearNotice: () => setNotice(null),
      refresh: (message) => {
        seenRef.current = readDataMark();
        setNotice(message);
        setEpoch((current) => current + 1);
      },
      operation,
      run: async (next, task) => {
        if (runningRef.current) return;
        runningRef.current = true;
        setOperation(next);
        try {
          await task();
        } finally {
          runningRef.current = false;
          setOperation(null);
        }
      },
    }),
    [notice, operation],
  );

  return (
    <DataRefreshContext.Provider value={value}>
      <Fragment key={epoch}>{children}</Fragment>
    </DataRefreshContext.Provider>
  );
}
