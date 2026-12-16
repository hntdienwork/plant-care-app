import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validBundle } from '../../content/__fixtures__/validBundle.ts';
import { listPlants } from '../../content/library';
import {
  createInMemoryRepositories,
  DataError,
  RepositoriesProvider,
  type DataRepositories,
} from '../../data';
import type { ProcessedImage } from '../../lib/image-resize';
import { NewPlantForm } from './NewPlantForm';

const TODAY = '2026-12-16';
const QUOTA_MESSAGE = 'Bộ nhớ trình duyệt đã đầy. Hãy xoá bớt ảnh hoặc cây cũ rồi thử lại.';

afterEach(() => {
  cleanup();
});

const fakeImage = async (): Promise<ProcessedImage> => ({
  blob: new Blob([new Uint8Array(100)], { type: 'image/jpeg' }),
  thumbnail: new Blob([new Uint8Array(20)], { type: 'image/jpeg' }),
  mimeType: 'image/jpeg',
  width: 80,
  height: 60,
});

function renderForm(repos: DataRepositories = createInMemoryRepositories()) {
  const plant = validBundle().plants[0]!;
  const router = createMemoryRouter(
    [
      {
        path: '/my-plants/new',
        element: <NewPlantForm plant={plant} today={TODAY} processImage={fakeImage} />,
      },
      { path: '/my-plants/:id', element: <p>Chi tiết</p> },
    ],
    { initialEntries: ['/my-plants/new'] },
  );
  render(
    <RepositoriesProvider repositories={repos}>
      <RouterProvider router={router} />
    </RepositoriesProvider>,
  );
  return { plant, router, repos };
}

const input = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

describe('AC-T5-2b: cách trồng lấy đúng từ dữ liệu của cây', () => {
  it('fixture có 2 cách trồng: đúng 2 lựa chọn, không có cách trồng của cây khác, chọn sẵn cái đầu', () => {
    const { plant } = renderForm();
    const group = screen.getByRole('group', { name: 'Cách trồng' });
    const radios = within(group).getAllByRole('radio') as HTMLInputElement[];
    expect(radios).toHaveLength(plant.plantingMethods.length);
    expect(radios).toHaveLength(2);
    for (const method of plant.plantingMethods) {
      expect(within(group).getByText(method.label)).toBeTruthy();
    }
    for (const other of listPlants().flatMap((p) => p.plantingMethods)) {
      expect(within(group).queryByText(other.label)).toBeNull();
    }
    expect(radios[0]!.checked).toBe(true);
    expect(input('Tên cây').value).toBe(`${plant.name} của tôi`);
    expect(input('Ngày bắt đầu').value).toBe(TODAY);
  });

  it('đổi cách trồng (bắt đầu ở giai đoạn 2) thì giai đoạn bắt đầu đổi theo', () => {
    renderForm();
    expect(screen.getByText(/Bắt đầu từ giai đoạn:/).textContent).toBe(
      'Bắt đầu từ giai đoạn: Gieo hạt',
    );
    fireEvent.click(screen.getByRole('radio', { name: /Trồng cây con/ }));
    expect(screen.getByText(/Bắt đầu từ giai đoạn:/).textContent).toBe(
      'Bắt đầu từ giai đoạn: Cây con',
    );
  });
});

describe('kiểm tra khi lưu (FR-12)', () => {
  it('tên rỗng và ngày quá xa: không lưu, lỗi dưới trường, aria-invalid, focus trường sai đầu tiên', async () => {
    const { repos } = renderForm();
    fireEvent.change(input('Tên cây'), { target: { value: '   ' } });
    fireEvent.change(input('Ngày bắt đầu'), { target: { value: '2027-01-16' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    });
    expect(input('Tên cây').getAttribute('aria-invalid')).toBe('true');
    expect(input('Ngày bắt đầu').getAttribute('aria-invalid')).toBe('true');
    const nameError = document.getElementById(input('Tên cây').getAttribute('aria-describedby')!);
    expect(nameError?.textContent).toBe('Tên cây cần từ 1 đến 50 ký tự.');
    const dateError = document.getElementById(
      input('Ngày bắt đầu').getAttribute('aria-describedby')!,
    );
    expect(dateError?.textContent).toBe('Ngày bắt đầu không được sau 15/01/2027.');
    expect(document.activeElement).toBe(input('Tên cây'));
    expect(await repos.plants.list()).toEqual([]);
  });
});

describe('AC-T5-2i: lưu lỗi thì dọn sạch và giữ giá trị trên form', () => {
  it.each([
    ['StageHistory', (r: DataRepositories) => vi.spyOn(r.stageHistory, 'create')],
    ['Photo', (r: DataRepositories) => vi.spyOn(r.photos, 'create')],
  ])('QUOTA_EXCEEDED ở bước tạo %s', async (_label, spyOn) => {
    const repos = createInMemoryRepositories();
    const photoCreate = vi.spyOn(repos.photos, 'create');
    spyOn(repos).mockRejectedValueOnce(new DataError('QUOTA_EXCEEDED', 'x'));
    const { router } = renderForm(repos);

    fireEvent.change(input('Tên cây'), { target: { value: 'Cây thử lỗi' } });
    fireEvent.change(input('Ngày bắt đầu'), { target: { value: '2026-12-10' } });
    fireEvent.change(input('Vị trí (tuỳ chọn)'), { target: { value: 'Góc sân' } });
    const file = new File([new Uint8Array(10)], 'a.jpg', { type: 'image/jpeg' });
    await act(async () => {
      fireEvent.change(input('Ảnh đại diện (tuỳ chọn)'), { target: { files: [file] } });
    });
    expect(await screen.findByRole('img', { name: 'Ảnh của Cây thử lỗi' })).toBeTruthy();
    const stageSelect = screen.getByLabelText('Giai đoạn hiện tại của cây') as HTMLSelectElement;
    fireEvent.change(stageSelect, { target: { value: 'cay-con' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    });

    expect((await screen.findByRole('alert')).textContent).toBe(QUOTA_MESSAGE);
    expect(router.state.location.pathname).toBe('/my-plants/new');
    expect(await repos.plants.list()).toEqual([]);
    const createdIds = (
      await Promise.all(photoCreate.mock.results.map((r) => r.value.catch(() => null)))
    )
      .filter(Boolean)
      .map((p) => (p as { id: string }).id);
    expect(await repos.photos.getMany(createdIds)).toEqual([]);

    expect(input('Tên cây').value).toBe('Cây thử lỗi');
    expect(input('Ngày bắt đầu').value).toBe('2026-12-10');
    expect(input('Vị trí (tuỳ chọn)').value).toBe('Góc sân');
    expect((screen.getByLabelText('Giai đoạn hiện tại của cây') as HTMLSelectElement).value).toBe(
      'cay-con',
    );
    expect(screen.getByRole('img', { name: 'Ảnh của Cây thử lỗi' })).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Lưu' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('lưu thành công: chuyển tới trang chi tiết của cây mới', async () => {
    const { router, repos } = renderForm();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    });
    const [plant] = await repos.plants.list();
    expect(plant).toBeTruthy();
    expect(router.state.location.pathname).toBe(`/my-plants/${plant!.id}`);
    expect(await repos.careTasks.listByDueDate({})).toEqual([]);
  });
});
