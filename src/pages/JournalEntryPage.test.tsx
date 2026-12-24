import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  createInMemoryRepositories,
  DataError,
  RepositoriesProvider,
  type DataRepositories,
  type NewPhoto,
  type NewUserPlant,
} from '../data';
import { addDays, formatDisplayDate } from '../domain/local-date';
import { ScheduleProvider } from '../features/schedule/ScheduleProvider';
import { ImageProcessingError } from '../lib/image-resize';
import { todayLocalDate } from '../lib/today';
import { EditJournalEntryPage, NewJournalEntryPage } from './JournalEntryPage';

const TODAY = todayLocalDate();
const CONTENT_ERROR = 'Hãy viết ghi chú hoặc thêm ít nhất một ảnh.';
const UNREADABLE = 'Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP.';

const PLANT: NewUserPlant = {
  speciesSlug: 'rau-den',
  name: 'Cây thử',
  startDate: TODAY,
  plantingMethod: 'm',
  location: null,
  coverPhotoId: null,
  currentStageKey: 'gieo-uom',
  stageEnteredOn: TODAY,
  status: 'active',
  endReason: null,
  endedOn: null,
};

const image = (label: string): NewPhoto => ({
  blob: new Blob([label], { type: 'image/jpeg' }),
  thumbnail: new Blob([`${label}-nho`], { type: 'image/jpeg' }),
  mimeType: 'image/jpeg',
  width: 80,
  height: 60,
});

/** jsdom không có canvas: file tên "hong..." là ảnh hỏng, còn lại thành ảnh giả mang nội dung file. */
const processImage = async (file: Blob) => {
  const { name } = file as File;
  if (name.startsWith('hong')) throw new ImageProcessingError('unreadable');
  return image(name);
};

beforeAll(() => {
  URL.createObjectURL ??= () => 'blob:test';
  URL.revokeObjectURL ??= () => undefined;
});
afterEach(cleanup);

async function renderPage(
  path: (ids: { plantId: string; entryId: string }) => string,
  options: { photos?: number; prepare?: (repos: DataRepositories) => Promise<void> } = {},
) {
  const repos = createInMemoryRepositories();
  const plant = await repos.plants.create(PLANT);
  const photoIds: string[] = [];
  for (let i = 1; i <= (options.photos ?? 0); i++) {
    photoIds.push((await repos.photos.create(image(`cu-${i}`))).id);
  }
  const entry = await repos.journal.create({
    plantId: plant.id,
    date: addDays(TODAY, -1),
    note: 'Ghi chú cũ',
    heightCm: 12.5,
    photoIds,
    stageKey: null,
  });
  await options.prepare?.(repos);
  const router = createMemoryRouter(
    [
      {
        path: '/my-plants/:plantId/journal/new',
        element: <NewJournalEntryPage processImage={processImage} />,
      },
      {
        path: '/my-plants/:plantId/journal/:entryId/edit',
        element: <EditJournalEntryPage processImage={processImage} />,
      },
      { path: '/my-plants/:plantId', element: <p>Chi tiết</p> },
      { path: '/thu-vien', element: <p>Trang khác</p> },
    ].map((route) => ({ ...route, element: <ScheduleProvider>{route.element}</ScheduleProvider> })),
    { initialEntries: [path({ plantId: plant.id, entryId: entry.id })] },
  );
  render(
    <RepositoriesProvider repositories={repos}>
      <RouterProvider router={router} />
    </RepositoriesProvider>,
  );
  await screen.findByRole('heading', { level: 1 });
  return { repos, plant, entry, router };
}

const newPath = ({ plantId }: { plantId: string }) => `/my-plants/${plantId}/journal/new`;
const editPath = ({ plantId, entryId }: { plantId: string; entryId: string }) =>
  `/my-plants/${plantId}/journal/${entryId}/edit`;

const field = (label: string | RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const save = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
  });
};
const pick = async (label: string, names: string[]) => {
  const files = names.map((name) => new File(['x'], name, { type: 'image/jpeg' }));
  await act(async () => {
    fireEvent.change(field(label), { target: { files } });
  });
  await waitFor(() => expect(screen.queryByText('Đang xử lý ảnh...')).toBeNull());
};
const previews = () => document.querySelectorAll('[data-photo-preview]').length;
const errorLines = () =>
  [...document.querySelectorAll('[data-photo-error]')].map((e) => e.textContent);
const overLimit = () => document.querySelector('[data-photo-over-limit]')?.textContent;

describe('kiểm khi lưu (FR-6, FR-8)', () => {
  it('AC-T7-1e: chỉ chiều cao hoặc ghi chú toàn khoảng trắng thì không lưu, focus vào ghi chú', async () => {
    const { repos, plant } = await renderPage(newPath);
    fireEvent.change(field(/Chiều cao/), { target: { value: '12' } });
    fireEvent.change(field('Ghi chú'), { target: { value: ' \n ' } });
    await save();
    expect(screen.getByText(CONTENT_ERROR)).toBeTruthy();
    expect(field('Ghi chú').getAttribute('aria-invalid')).toBe('true');
    const describedBy = field('Ghi chú').getAttribute('aria-describedby')!.split(' ');
    expect(describedBy).toContain(screen.getByText(CONTENT_ERROR).id);
    expect(document.activeElement).toBe(field('Ghi chú'));
    // Rời trường mà vẫn chưa có nội dung thì lỗi còn đó.
    fireEvent.blur(field('Ghi chú'));
    expect(screen.getByText(CONTENT_ERROR)).toBeTruthy();
    expect(await repos.journal.listByPlant(plant.id)).toHaveLength(1);

    // Thêm ảnh thì hết lỗi và lưu được.
    await pick('Chọn ảnh', ['a.jpg']);
    expect(screen.queryByText(CONTENT_ERROR)).toBeNull();
    await save();
    const [latest] = await repos.journal.listByPlant(plant.id);
    expect(latest).toMatchObject({ date: TODAY, note: '', heightCm: 12, stageKey: 'gieo-uom' });
    expect(latest!.photoIds).toHaveLength(1);
  });

  it('nhiều trường sai: báo hết, focus trường sai đầu tiên', async () => {
    await renderPage(newPath);
    fireEvent.change(field('Ngày'), { target: { value: addDays(TODAY, 1) } });
    fireEvent.change(field('Ghi chú'), { target: { value: 'a'.repeat(2001) } });
    fireEvent.change(field(/Chiều cao/), { target: { value: '12,55' } });
    expect(screen.getByText('2001/2000')).toBeTruthy();
    await save();
    expect(screen.getByText('Ngày không được ở tương lai.')).toBeTruthy();
    expect(screen.getByText('Ghi chú tối đa 2000 ký tự.')).toBeTruthy();
    expect(screen.getByText(/Chiều cao cần từ 0 đến 1000 cm/)).toBeTruthy();
    expect(field('Ghi chú').value).toHaveLength(2001);
    expect(document.activeElement).toBe(field('Ngày'));
  });
});

describe('ảnh (FR-10, FR-14)', () => {
  it('AC-T7-2b: có 4 ảnh, thêm 1 file lỗi và 1 file tốt thì đủ 5; thêm nữa thì bị khoá', async () => {
    await renderPage(newPath);
    await pick('Chọn ảnh', ['1.jpg', '2.jpg', '3.jpg']);
    await pick('Chụp ảnh', ['4.jpg']);
    expect(previews()).toBe(4);
    await pick('Chọn ảnh', ['hong.jpg', '5.jpg']);
    expect(previews()).toBe(5);
    expect(errorLines()).toEqual([`hong.jpg: ${UNREADABLE}`]);
    expect(overLimit()).toBeUndefined();
    expect(field('Chụp ảnh').disabled && field('Chọn ảnh').disabled).toBe(true);
    expect(screen.getByText('Đã đủ 5 ảnh.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ ảnh 5' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Bỏ ảnh 4' }));
    expect(field('Chọn ảnh').disabled).toBe(false);
    await pick('Chọn ảnh', ['6.jpg', '7.jpg', '8.jpg']);
    expect(previews()).toBe(5);
    // Dòng lỗi của lượt trước được thay.
    expect(errorLines()).toEqual([]);
    expect(overLimit()).toBe('Mỗi mục tối đa 5 ảnh. Chưa thêm: 7.jpg, 8.jpg.');
  });

  it('NFR-3: bỏ ảnh cuối cùng thì focus về ô chọn ảnh', async () => {
    await renderPage(newPath);
    await pick('Chọn ảnh', ['1.jpg']);
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ ảnh 1' }));
    expect(previews()).toBe(0);
    expect(document.activeElement).toBe(field('Chọn ảnh'));
  });
});

describe('sửa mục (FR-18)', () => {
  it('điền sẵn giá trị; bỏ ảnh 1, thêm ảnh mới: ảnh giữ lại đứng trước', async () => {
    const { repos, entry } = await renderPage(editPath, { photos: 2 });
    expect(field('Ngày').value).toBe(entry.date);
    expect(field('Ghi chú').value).toBe('Ghi chú cũ');
    expect(field(/Chiều cao/).value).toBe('12,5');
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ ảnh 1' }));
    await pick('Chọn ảnh', ['moi.jpg']);
    expect(await repos.photos.getById(entry.photoIds[0]!)).not.toBeNull();
    await save();
    const saved = (await repos.journal.getById(entry.id))!;
    expect(saved.photoIds).toHaveLength(2);
    expect(saved.photoIds[0]).toBe(entry.photoIds[1]);
    expect(await repos.photos.getById(entry.photoIds[0]!)).toBeNull();
  });

  it('ảnh thiếu bản ghi: hiện chữ thay thế, sửa ghi chú vẫn lưu được', async () => {
    const { repos, entry } = await renderPage(editPath, {
      photos: 1,
      prepare: async (repos) => {
        vi.spyOn(repos.photos, 'getMany').mockResolvedValue([]);
      },
    });
    expect(screen.getByText('Không hiển thị được ảnh này.')).toBeTruthy();
    fireEvent.change(field('Ghi chú'), { target: { value: 'Mới' } });
    await save();
    expect(await repos.journal.getById(entry.id)).toMatchObject({
      note: 'Mới',
      photoIds: entry.photoIds,
    });
  });
});

describe('AC-T7-7d: lỗi lưu, form giữ nguyên nội dung', () => {
  const ENDED = 'Cây đã kết thúc, nhật ký chỉ xem được.';
  const GONE = 'Mục nhật ký hoặc cây không còn nữa.';

  it('cây vừa kết thúc ở nơi khác: ghi mới báo lỗi, dữ liệu không đổi', async () => {
    const { repos, plant, entry } = await renderPage(newPath);
    fireEvent.change(field('Ghi chú'), { target: { value: 'Đang gõ' } });
    await pick('Chọn ảnh', ['a.jpg']);
    await repos.plants.update(plant.id, { status: 'dead', endedOn: TODAY });
    await save();
    expect(screen.getByRole('alert').textContent).toBe(ENDED);
    expect(field('Ghi chú').value).toBe('Đang gõ');
    expect(previews()).toBe(1);
    expect(await repos.journal.listByPlant(plant.id)).toEqual([entry]);
  });

  it('cây vừa kết thúc: xoá mục cũng bị từ chối', async () => {
    const { repos, plant, entry } = await renderPage(editPath);
    await repos.plants.update(plant.id, { status: 'dead', endedOn: TODAY });
    fireEvent.click(screen.getByRole('button', { name: 'Xoá mục này' }));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.textContent).toContain(formatDisplayDate(entry.date));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Xoá mục' }));
    });
    expect(screen.getByRole('alert').textContent).toBe(ENDED);
    expect(await repos.journal.getById(entry.id)).toEqual(entry);
  });

  it('mục hoặc cây vừa bị xoá ở nơi khác', async () => {
    const { repos, plant } = await renderPage(editPath);
    await repos.plants.delete(plant.id);
    await save();
    expect(screen.getByRole('alert').textContent).toBe(GONE);
    expect(field('Ghi chú').value).toBe('Ghi chú cũ');
  });

  it('ảnh duy nhất đã bị thay ở nơi khác: không lưu mục trống, thêm ghi chú thì lưu được', async () => {
    const { repos, entry, router } = await renderPage(editPath, { photos: 1 });
    fireEvent.change(field('Ghi chú'), { target: { value: '' } });
    fireEvent.change(field(/Chiều cao/), { target: { value: '5' } });
    const other = await repos.journal.updateWithPhotos(entry.id, {
      patch: { note: '' },
      keepPhotoIds: [],
      newPhotos: [image('Q')],
    });
    await save();
    expect(screen.getByRole('alert').textContent).toBe(
      'Ảnh của mục này đã bị bỏ ở nơi khác. Hãy viết ghi chú hoặc thêm ít nhất một ảnh.',
    );
    expect(field(/Chiều cao/).value).toBe('5');
    expect(previews()).toBe(1);
    expect(await repos.journal.getById(entry.id)).toEqual(other);
    expect(await repos.photos.getById(other.photoIds[0]!)).not.toBeNull();

    fireEvent.change(field('Ghi chú'), { target: { value: 'Thêm chữ' } });
    await save();
    expect(router.state.location.pathname).toBe(`/my-plants/${entry.plantId}`);
    expect(await repos.journal.getById(entry.id)).toMatchObject({ note: 'Thêm chữ', heightCm: 5 });
  });

  it('lỗi khác: thông báo FR-28, bấm lại thì lưu được', async () => {
    const { repos, plant, router } = await renderPage(newPath);
    fireEvent.change(field('Ghi chú'), { target: { value: 'Lần hai' } });
    vi.spyOn(repos.journal, 'createWithPhotos').mockRejectedValueOnce(
      new DataError('STORAGE_UNAVAILABLE', 'x'),
    );
    await save();
    expect(screen.getByRole('alert').textContent).toBe('Không lưu được nhật ký. Vui lòng thử lại.');
    await save();
    expect(router.state.location.pathname).toBe(`/my-plants/${plant.id}`);
    expect(await repos.journal.listByPlant(plant.id)).toHaveLength(2);
  });
});

describe('rời trang khi đang lưu', () => {
  it('Huỷ không bấm được lúc đang lưu; đã sang trang khác thì lưu xong không bị kéo về', async () => {
    const { repos, plant, router } = await renderPage(newPath);
    fireEvent.change(field('Ghi chú'), { target: { value: 'Lưu chậm' } });
    expect(screen.getByRole('link', { name: 'Huỷ' })).toBeTruthy();
    const create = repos.journal.createWithPhotos;
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(repos.journal, 'createWithPhotos').mockImplementation(async (input) => {
      await gate;
      return create(input);
    });
    await save();
    expect(screen.queryByRole('link', { name: 'Huỷ' })).toBeNull();
    expect((screen.getByRole('button', { name: 'Huỷ' }) as HTMLButtonElement).disabled).toBe(true);

    await act(async () => {
      await router.navigate('/thu-vien');
    });
    expect(screen.getByText('Trang khác')).toBeTruthy();
    await act(async () => {
      release();
    });
    await waitFor(async () => expect(await repos.journal.listByPlant(plant.id)).toHaveLength(2));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(router.state.location.pathname).toBe('/thu-vien');
  });
});

describe('không mở được form (FR-2)', () => {
  it('đọc dữ liệu lỗi: thông báo tiếng Việt và link về trang chi tiết', async () => {
    await renderPage(newPath, {
      prepare: async (repos) => {
        vi.spyOn(repos.plants, 'getById').mockRejectedValue(new Error('x'));
      },
    });
    expect(screen.getByRole('alert').textContent).toMatch(/Không đọc được dữ liệu nhật ký/);
    expect(screen.getByRole('link', { name: 'Về trang chi tiết cây' })).toBeTruthy();
  });
});
