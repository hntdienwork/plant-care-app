import type { DataRepositories } from '../data';

/**
 * Hook kiểm thử e2e (mục 10.2 phân tích T2). Chỉ có tác dụng ở bản build cho e2e
 * (VITE_E2E_HOOKS=true, xem vite.config.ts). Ở build thường `__E2E_HOOKS__` là hằng false nên
 * toàn bộ thân hàm bị loại khi build, `dist/` không chứa tên hook.
 */
export function installE2eHook(repositories: DataRepositories): void {
  if (__E2E_HOOKS__) {
    (window as unknown as Record<string, unknown>)['__PLANT_CARE_E2E__'] = repositories;
  }
}
