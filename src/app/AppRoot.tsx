import { useEffect, useState, type ReactNode } from 'react';
import { isDataError, RepositoriesProvider, type DataRepositories } from '../data';
import {
  LoadingScreen,
  StorageErrorScreen,
  VersionChangedScreen,
  type BootErrorCode,
} from './BootScreens';

export interface OpenRepositoriesHandlers {
  /** Gọi khi tab khác nâng cấp DB (kết nối hiện tại đã đóng). */
  onVersionChange: () => void;
}

interface AppRootProps {
  /** Mở bộ repository. App thật mở IndexedDB, test tiêm hàm giả. */
  openRepositories: (handlers: OpenRepositoriesHandlers) => Promise<DataRepositories>;
  /** Gọi một lần sau khi mở dữ liệu thành công (vd xin persistent storage). */
  onReady?: (repositories: DataRepositories) => void;
  children: ReactNode;
}

type BootState =
  | { kind: 'loading' }
  | { kind: 'ready'; repositories: DataRepositories }
  | { kind: 'error'; code: BootErrorCode }
  | { kind: 'version-changed' };

function bootErrorCode(error: unknown): BootErrorCode {
  if (isDataError(error, 'SCHEMA_TOO_NEW')) return 'SCHEMA_TOO_NEW';
  if (isDataError(error, 'MIGRATION_FAILED')) return 'MIGRATION_FAILED';
  return 'STORAGE_UNAVAILABLE';
}

/**
 * Mở dữ liệu trước khi render các trang. Trong lúc mở: màn "Đang tải dữ liệu...".
 * Mở lỗi: màn hình lỗi thay cho toàn bộ app (K9). Thành công: cung cấp repository cho `children`.
 */
export function AppRoot({ openRepositories, onReady, children }: AppRootProps) {
  const [state, setState] = useState<BootState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    let opened: DataRepositories | null = null;

    openRepositories({
      onVersionChange: () => {
        if (!cancelled) setState({ kind: 'version-changed' });
      },
    }).then(
      (repositories) => {
        if (cancelled) {
          void repositories.close();
          return;
        }
        opened = repositories;
        setState({ kind: 'ready', repositories });
        onReady?.(repositories);
      },
      (error: unknown) => {
        if (!cancelled) setState({ kind: 'error', code: bootErrorCode(error) });
      },
    );

    return () => {
      cancelled = true;
      if (opened) void opened.close();
    };
  }, [openRepositories, onReady]);

  switch (state.kind) {
    case 'loading':
      return <LoadingScreen />;
    case 'error':
      return <StorageErrorScreen code={state.code} />;
    case 'version-changed':
      return <VersionChangedScreen />;
    case 'ready':
      return (
        <RepositoriesProvider repositories={state.repositories}>{children}</RepositoriesProvider>
      );
  }
}
