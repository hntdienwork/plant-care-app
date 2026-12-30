import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { DataRefreshContext, type DataRefresh } from './data-refresh-context';

/**
 * Bọc toàn bộ giao diện đọc dữ liệu. Kho bị thay hoặc xoá thì dựng lại từ đầu (đổi key), nên không trang nào, form
 * nào hay lịch việc nào còn giữ dữ liệu cũ (FR-16).
 */
export function DataRefreshProvider({ children }: { children: ReactNode }) {
  const [epoch, setEpoch] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const value = useMemo<DataRefresh>(
    () => ({
      notice,
      clearNotice: () => setNotice(null),
      refresh: (message) => {
        setNotice(message);
        setEpoch((current) => current + 1);
      },
    }),
    [notice],
  );

  return (
    <DataRefreshContext.Provider value={value}>
      <Fragment key={epoch}>{children}</Fragment>
    </DataRefreshContext.Provider>
  );
}
