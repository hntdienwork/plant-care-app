import type { ReactNode } from 'react';
import { RepositoriesContext } from './repositories-context';
import type { DataRepositories } from './repositories/types';

interface RepositoriesProviderProps {
  repositories: DataRepositories;
  children: ReactNode;
}

/** Cung cấp bộ repository cho cây component bên dưới (đọc bằng `useRepositories()`). */
export function RepositoriesProvider({ repositories, children }: RepositoriesProviderProps) {
  return (
    <RepositoriesContext.Provider value={repositories}>{children}</RepositoriesContext.Provider>
  );
}
