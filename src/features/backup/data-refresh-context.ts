import { createContext, useContext } from 'react';

/** Việc đang chạy trên toàn bộ kho. `check`: đang kiểm file để khôi phục. */
export type DataOperation = 'backup' | 'check' | 'restore' | 'clear';

export interface DataRefresh {
  /** Thông báo của lần dựng lại gần nhất, chưa hiện cho người dùng. */
  notice: string | null;
  clearNotice: () => void;
  /** Gọi sau khi dịch vụ vừa thay hoặc xoá toàn bộ kho: dựng lại giao diện từ dữ liệu mới (FR-16). */
  refresh: (notice: string | null) => void;
  /** Còn giá trị khi rời trang Cài đặt giữa chừng rồi quay lại. */
  operation: DataOperation | null;
  /** Mỗi lúc chỉ một việc: đang có việc khác thì không chạy `task`. */
  run: (operation: DataOperation, task: () => Promise<void>) => Promise<void>;
}

/** Không có provider (test từng phần giao diện) thì không làm gì. */
export const DataRefreshContext = createContext<DataRefresh>({
  notice: null,
  clearNotice: () => undefined,
  refresh: () => undefined,
  operation: null,
  run: (_operation, task) => task(),
});

export function useDataRefresh(): DataRefresh {
  return useContext(DataRefreshContext);
}
