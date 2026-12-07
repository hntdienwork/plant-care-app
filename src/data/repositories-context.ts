import { createContext, useContext } from 'react';
import type { DataRepositories } from './repositories/types';

/** Context chứa bộ repository đang dùng. Giá trị do AppRoot cung cấp sau khi mở DB thành công. */
export const RepositoriesContext = createContext<DataRepositories | null>(null);

/**
 * Lấy bộ repository trong component/page. Ví dụ:
 * `const { plants } = useRepositories(); const list = await plants.list();`
 */
export function useRepositories(): DataRepositories {
  const repositories = useContext(RepositoriesContext);
  if (!repositories) {
    throw new Error('useRepositories() phải được dùng bên trong <RepositoriesProvider>.');
  }
  return repositories;
}
