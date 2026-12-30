import { createContext, useContext } from 'react';

export interface DataRefresh {
  /** Thông báo của lần dựng lại gần nhất, chưa hiện cho người dùng. */
  notice: string | null;
  clearNotice: () => void;
  /** Gọi sau khi toàn bộ kho vừa bị thay hoặc xoá: dựng lại giao diện từ dữ liệu mới (FR-16). */
  refresh: (notice: string | null) => void;
}

/** Không có provider (test từng phần giao diện) thì không làm gì. */
export const DataRefreshContext = createContext<DataRefresh>({
  notice: null,
  clearNotice: () => undefined,
  refresh: () => undefined,
});

export function useDataRefresh(): DataRefresh {
  return useContext(DataRefreshContext);
}
