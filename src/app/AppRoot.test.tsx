import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createInMemoryRepositories,
  DataError,
  useRepositories,
  type DataRepositories,
} from '../data';
import { AppRoot, type OpenRepositoriesHandlers } from './AppRoot';

afterEach(() => {
  cleanup();
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function SchemaVersionProbe() {
  const repositories = useRepositories();
  return <p data-testid="probe">{typeof repositories.plants.list}</p>;
}

function heading() {
  return screen.getByRole('heading', { level: 1 }).textContent;
}

describe('AppRoot: mở dữ liệu trước khi render trang (AC-T2-6)', () => {
  it('đang mở thì hiện "Đang tải dữ liệu...", mở xong thì render trang và gọi onReady 1 lần', async () => {
    const pending = deferred<DataRepositories>();
    const onReady = vi.fn();
    render(
      <AppRoot openRepositories={() => pending.promise} onReady={onReady}>
        <SchemaVersionProbe />
      </AppRoot>,
    );
    expect(screen.getByRole('status').textContent).toBe('Đang tải dữ liệu...');
    expect(screen.queryByTestId('probe')).toBeNull();

    const repositories = createInMemoryRepositories();
    await act(async () => {
      pending.resolve(repositories);
    });
    expect(screen.getByTestId('probe').textContent).toBe('function');
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledWith(repositories);
  });

  it.each([
    [
      'STORAGE_UNAVAILABLE',
      new DataError('STORAGE_UNAVAILABLE', 'x'),
      'Không thể lưu dữ liệu trên trình duyệt này',
    ],
    [
      'lỗi lạ (không phải DataError)',
      new Error('boom'),
      'Không thể lưu dữ liệu trên trình duyệt này',
    ],
    [
      'SCHEMA_TOO_NEW',
      new DataError('SCHEMA_TOO_NEW', 'x'),
      'Dữ liệu được tạo bởi phiên bản mới hơn',
    ],
    ['MIGRATION_FAILED', new DataError('MIGRATION_FAILED', 'x'), 'Không thể cập nhật dữ liệu'],
  ])('mở lỗi %s thì hiện màn lỗi tương ứng thay cho toàn bộ app', async (_label, error, title) => {
    const onReady = vi.fn();
    render(
      <AppRoot openRepositories={() => Promise.reject(error)} onReady={onReady}>
        <SchemaVersionProbe />
      </AppRoot>,
    );
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy();
    expect(screen.queryByTestId('probe')).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(onReady).not.toHaveBeenCalled();
    // document.title được đặt trong effect, có thể chạy sau khi heading đã hiện.
    await waitFor(() => expect(document.title).toBe(`${title} - Vườn Nhà`));
  });

  it('màn SCHEMA_TOO_NEW nói rõ dữ liệu không bị xoá; MIGRATION_FAILED nói dữ liệu cũ vẫn còn', async () => {
    render(
      <AppRoot openRepositories={() => Promise.reject(new DataError('SCHEMA_TOO_NEW', 'x'))}>
        <p />
      </AppRoot>,
    );
    expect(await screen.findByText('Dữ liệu của bạn không bị xoá.')).toBeTruthy();
    cleanup();
    render(
      <AppRoot openRepositories={() => Promise.reject(new DataError('MIGRATION_FAILED', 'x'))}>
        <p />
      </AppRoot>,
    );
    expect(await screen.findByText(/Dữ liệu cũ của bạn vẫn còn nguyên/)).toBeTruthy();
  });

  it('tab khác nâng cấp DB thì hiện thông báo tải lại trang', async () => {
    let handlers: OpenRepositoriesHandlers | null = null;
    render(
      <AppRoot
        openRepositories={(h) => {
          handlers = h;
          return Promise.resolve(createInMemoryRepositories());
        }}
      >
        <SchemaVersionProbe />
      </AppRoot>,
    );
    await screen.findByTestId('probe');
    await act(async () => {
      handlers!.onVersionChange();
    });
    expect(heading()).toBe('Ứng dụng vừa được cập nhật');
    expect(screen.getByText('Ứng dụng vừa được cập nhật. Hãy tải lại trang.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tải lại trang' })).toBeTruthy();
  });

  it('unmount trước khi mở xong thì đóng kết nối vừa mở, không đổi state', async () => {
    const pending = deferred<DataRepositories>();
    const { unmount } = render(
      <AppRoot openRepositories={() => pending.promise}>
        <SchemaVersionProbe />
      </AppRoot>,
    );
    unmount();
    const repositories = createInMemoryRepositories();
    const close = vi.spyOn(repositories, 'close');
    await act(async () => {
      pending.resolve(repositories);
    });
    expect(close).toHaveBeenCalledTimes(1);
  });
});

describe('useRepositories', () => {
  it('dùng ngoài provider thì báo lỗi rõ ràng', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<SchemaVersionProbe />)).toThrow(/RepositoriesProvider/);
  });
});
