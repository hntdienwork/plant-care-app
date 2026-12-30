import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../app/routes';
import { WelcomeGate } from '../app/WelcomeGate';
import {
  createInMemoryRepositories,
  DataError,
  RepositoriesProvider,
  type DataRepositories,
  type NewUserPlant,
  type StorageManagerLike,
} from '../data';
import { createBackup } from '../features/backup/backup-service';
import { DataRefreshProvider } from '../features/backup/DataRefreshProvider';

const PLANT: NewUserPlant = {
  speciesSlug: 'rau-den',
  name: 'Cây A',
  startDate: '2026-12-01',
  plantingMethod: 'm',
  location: null,
  coverPhotoId: null,
  currentStageKey: 'gieo-uom',
  stageEnteredOn: '2026-12-01',
  status: 'harvested',
  endReason: null,
  endedOn: '2026-12-10',
};

const define = (name: 'storage' | 'canShare' | 'share', value: unknown) =>
  Object.defineProperty(navigator, name, { value, configurable: true });
const useStorage = (storage: StorageManagerLike | undefined) => define('storage', storage);

/** Promise mà test tự cho xong. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

let downloads: string[];

beforeEach(() => {
  downloads = [];
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => undefined;
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push(this.download);
  });
});
afterEach(() => {
  cleanup();
  for (const name of ['storage', 'canShare', 'share']) Reflect.deleteProperty(navigator, name);
});

async function renderSettings(prepare?: (repos: DataRepositories) => Promise<unknown>) {
  const repos = createInMemoryRepositories();
  await repos.settings.update({ welcomeSeenAt: '2026-12-01T00:00:00.000Z' });
  await prepare?.(repos);
  const router = createMemoryRouter(routes, { initialEntries: ['/settings'] });
  render(
    <RepositoriesProvider repositories={repos}>
      <DataRefreshProvider>
        <WelcomeGate>
          <RouterProvider router={router} />
        </WelcomeGate>
      </DataRefreshProvider>
    </RepositoriesProvider>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Cài đặt' });
  await waitFor(() => expect(screen.queryByText('Đang đọc...')).toBeNull());
  return { repos, router };
}

const info = (key: string) => document.querySelector(`[data-info="${key}"]`)!.textContent;
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const press = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};

describe('AC-T8-6: thông tin lưu trữ', () => {
  it('không có navigator.storage, chưa sao lưu', async () => {
    useStorage(undefined);
    await renderSettings();
    expect(info('usage')).toBe('Trình duyệt không cho biết.');
    expect(info('last-backup')).toBe('Chưa sao lưu lần nào.');
    expect(info('persistence')).toBe('Trình duyệt không cho biết.');
  });

  it.each([
    [true, 'Trình duyệt sẽ không tự xoá dữ liệu này.'],
    [
      false,
      'Trình duyệt có thể tự xoá khi máy thiếu bộ nhớ hoặc lâu không mở app. Hãy sao lưu định kỳ.',
    ],
  ])('persisted = %s; hiện dung lượng và giờ sao lưu; không gọi persist()', async (value, text) => {
    const persist = vi.fn();
    useStorage({
      persist,
      persisted: async () => value,
      estimate: async () => ({ usage: 2.55 * 1024 * 1024 }),
    });
    const local = new Date(2026, 11, 5, 7, 9);
    await renderSettings((repos) => repos.settings.update({ lastBackupAt: local.toISOString() }));
    expect(info('usage')).toBe('Khoảng 2,6 MB (gồm cả phần lưu để mở app khi mất mạng)');
    expect(info('last-backup')).toBe('05/12/2026 07:09');
    expect(info('persistence')).toBe(text);
    expect(persist).not.toHaveBeenCalled();
  });

  it('estimate() lỗi hoặc không có usage', async () => {
    useStorage({ estimate: () => Promise.reject(new Error('x')) });
    await renderSettings();
    expect(info('usage')).toBe('Trình duyệt không cho biết.');
  });
});

describe('sao lưu', () => {
  const CREATED = /Đã tạo file sao lưu\. Hãy kiểm tra file trong mục Tải xuống/;

  it('bấm nhiều lần liên tiếp chỉ tạo và tải 1 file; giờ sao lưu mới hiện ngay', async () => {
    const { repos } = await renderSettings();
    const readAll = vi.spyOn(repos.backup, 'readAll');
    const create = button('Sao lưu dữ liệu');
    await act(async () => {
      create.click();
      create.click();
      create.click();
    });
    expect(await screen.findByText(CREATED)).toBeTruthy();
    expect(readAll).toHaveBeenCalledTimes(1);
    expect(downloads).toEqual([expect.stringMatching(/^plant-care-backup-\d{4}-\d\d-\d\d\.json$/)]);
    await waitFor(() => expect(info('last-backup')).toMatch(/^\d\d\/\d\d\/\d{4} \d\d:\d\d$/));
    expect(screen.getByRole('link', { name: 'Tải lại file' })).toBeTruthy();
  });

  it('đang tạo thì nút vô hiệu và đổi chữ', async () => {
    const { repos } = await renderSettings();
    vi.spyOn(repos.backup, 'readAll').mockReturnValue(new Promise(() => undefined));
    await press(button('Sao lưu dữ liệu'));
    expect(button('Đang tạo file sao lưu...').disabled).toBe(true);
  });

  it('tạo lỗi: có alert, không tải gì, giờ sao lưu không đổi, bấm lại được', async () => {
    const { repos } = await renderSettings();
    vi.spyOn(repos.backup, 'readAll').mockRejectedValueOnce(
      new DataError('STORAGE_UNAVAILABLE', 'x'),
    );
    await press(button('Sao lưu dữ liệu'));
    expect(screen.getByRole('alert').textContent).toMatch(/Không tạo được file sao lưu/);
    expect(downloads).toEqual([]);
    expect(info('last-backup')).toBe('Chưa sao lưu lần nào.');
    await press(button('Sao lưu dữ liệu'));
    expect(await screen.findByText(CREATED)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  describe('AC-T8-1d: chia sẻ file', () => {
    it.each([
      ['không có canShare', undefined],
      ['canShare trả false', () => false],
    ])('%s: không có nút', async (_label, canShare) => {
      define('canShare', canShare);
      await renderSettings();
      await press(button('Sao lưu dữ liệu'));
      await screen.findByText(CREATED);
      expect(screen.queryByRole('button', { name: 'Chia sẻ file' })).toBeNull();
    });

    it('canShare nhận file: có nút; đóng bảng chia sẻ không báo lỗi, lỗi khác thì báo', async () => {
      const share = vi
        .fn()
        .mockRejectedValueOnce(new DOMException('x', 'AbortError'))
        .mockRejectedValueOnce(new DOMException('x', 'NotAllowedError'));
      const canShare = vi.fn(({ files }: { files: File[] }) => files[0]!.name.endsWith('.json'));
      define('canShare', canShare);
      define('share', share);
      await renderSettings();
      await press(button('Sao lưu dữ liệu'));
      await screen.findByText(CREATED);
      await press(button('Chia sẻ file'));
      expect(share).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('alert')).toBeNull();
      await press(button('Chia sẻ file'));
      expect(screen.getByRole('alert').textContent).toMatch(/Không chia sẻ được file/);
    });
  });
});

describe('Sao lưu, Khôi phục, Xoá khoá lẫn nhau', () => {
  const input = () => screen.getByLabelText<HTMLInputElement>('Chọn file sao lưu');

  it('đang sao lưu: không khôi phục, xoá được, kể cả khi rời trang rồi quay lại; xong thì mở khoá', async () => {
    const { repos, router } = await renderSettings();
    const snapshot = await repos.backup.readAll();
    const gate = deferred<typeof snapshot>();
    const readAll = vi.spyOn(repos.backup, 'readAll').mockReturnValueOnce(gate.promise);
    await press(button('Sao lưu dữ liệu'));
    expect(input().disabled).toBe(true);
    expect(button('Xoá toàn bộ dữ liệu').disabled).toBe(true);

    await act(() => router.navigate('/today'));
    await act(() => router.navigate('/settings'));
    expect(button('Đang tạo file sao lưu...').disabled).toBe(true);
    expect(input().disabled).toBe(true);
    expect(button('Xoá toàn bộ dữ liệu').disabled).toBe(true);

    await act(async () => gate.resolve(snapshot));
    await waitFor(() => expect(button('Sao lưu dữ liệu').disabled).toBe(false));
    expect(input().disabled).toBe(false);
    expect(button('Xoá toàn bộ dữ liệu').disabled).toBe(false);
    expect(readAll).toHaveBeenCalledTimes(1);
    expect(downloads).toHaveLength(1);
    await waitFor(() => expect(info('last-backup')).toMatch(/^\d\d\//));
  });

  it('đang kiểm file: không sao lưu, xoá được', async () => {
    const { repos } = await renderSettings();
    const { file } = await createBackup(repos);
    const gate = deferred<{ plants: number; journal: number; photos: number }>();
    vi.spyOn(repos.backup, 'counts').mockReturnValueOnce(gate.promise);
    fireEvent.change(input(), { target: { files: [file] } });
    expect(button('Sao lưu dữ liệu').disabled).toBe(true);
    expect(button('Xoá toàn bộ dữ liệu').disabled).toBe(true);
    await act(async () => gate.resolve({ plants: 0, journal: 0, photos: 0 }));
    expect(await screen.findByRole('alertdialog')).toBeTruthy();
    expect(button('Sao lưu dữ liệu').disabled).toBe(false);
  });

  it('hộp thoại xoá mở ra khi sao lưu vừa bắt đầu: không xác nhận được cho tới khi sao lưu xong', async () => {
    const { repos } = await renderSettings();
    const snapshot = await repos.backup.readAll();
    const counts = deferred<{ plants: number; journal: number; photos: number }>();
    vi.spyOn(repos.backup, 'counts').mockReturnValueOnce(counts.promise);
    const gate = deferred<typeof snapshot>();
    vi.spyOn(repos.backup, 'readAll').mockReturnValueOnce(gate.promise);
    await press(button('Xoá toàn bộ dữ liệu'));
    await press(button('Sao lưu dữ liệu'));
    await act(async () => counts.resolve({ plants: 0, journal: 0, photos: 0 }));
    fireEvent.change(screen.getByLabelText('Gõ XOÁ để xác nhận'), { target: { value: 'XOÁ' } });
    expect(button('Xoá vĩnh viễn').disabled).toBe(true);
    await act(async () => gate.resolve(snapshot));
    await waitFor(() => expect(button('Xoá vĩnh viễn').disabled).toBe(false));
  });
});

describe('xoá toàn bộ', () => {
  it('nút chỉ bật khi gõ đúng; lỗi thì báo và dữ liệu còn; xong thì về màn chào mừng ở /today', async () => {
    const { repos, router } = await renderSettings((r) => r.plants.create(PLANT));
    await press(button('Xoá toàn bộ dữ liệu'));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.textContent).toContain('1 cây, 0 mục nhật ký, 0 ảnh');
    const confirm = within(dialog).getByRole<HTMLButtonElement>('button', {
      name: 'Xoá vĩnh viễn',
    });
    const input = within(dialog).getByLabelText('Gõ XOÁ để xác nhận');
    expect(confirm.disabled).toBe(true);
    fireEvent.change(input, { target: { value: 'xo' } });
    expect(confirm.disabled).toBe(true);
    fireEvent.change(input, { target: { value: ' xóa ' } });
    expect(confirm.disabled).toBe(false);

    vi.spyOn(repos.backup, 'clearAll').mockRejectedValueOnce(
      new DataError('STORAGE_UNAVAILABLE', 'x'),
    );
    await press(confirm);
    expect(within(dialog).getByRole('alert').textContent).toMatch(/Dữ liệu hiện có không thay đổi/);
    expect((await repos.backup.counts()).plants).toBe(1);

    await press(confirm);
    expect(await screen.findByRole('button', { name: 'Bắt đầu' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/today');
    expect((await repos.backup.readAll()).settings).toBeNull();
  });
});
