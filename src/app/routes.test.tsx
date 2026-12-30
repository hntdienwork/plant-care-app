import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createInMemoryRepositories,
  RepositoriesProvider,
  type DataRepositories,
  type UserPlant,
} from '../data';
import { APP_NAME } from '../lib/app-info';
import { routes } from './routes';
import { WelcomeGate } from './WelcomeGate';

/**
 * T5 (FR-40): trang "Cây của tôi" đọc repository, nên test render route cung cấp repository in-memory
 * có `welcomeSeenAt` khác null (không hiện màn chào mừng) và bọc WelcomeGate như app thật.
 */
async function seenRepositories(): Promise<DataRepositories> {
  const repos = createInMemoryRepositories();
  await repos.settings.update({ welcomeSeenAt: '2026-12-01T00:00:00.000Z' });
  return repos;
}

async function renderAt(path: string, existing?: DataRepositories) {
  const repos = existing ?? (await seenRepositories());
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <RepositoriesProvider repositories={repos}>
      <WelcomeGate>
        <RouterProvider router={router} />
      </WelcomeGate>
    </RepositoriesProvider>,
  );
  await screen.findByRole('heading', { level: 1 });
  return { router, repos };
}

function heading() {
  return screen.getByRole('heading', { level: 1 });
}

function nav() {
  return screen.getByRole('navigation', { name: 'Điều hướng chính' });
}

function activeNavLabel() {
  return within(nav()).getByRole('link', { current: 'page' }).textContent;
}

const PLANT_INPUT = {
  speciesSlug: 'rau-den',
  name: 'Cây thử',
  startDate: '2026-12-01',
  plantingMethod: 'gieo-uom-roi-cay',
  location: null,
  coverPhotoId: null,
  currentStageKey: 'gieo-uom',
  stageEnteredOn: '2026-12-01',
  status: 'active',
  endReason: null,
  endedOn: null,
} satisfies Omit<UserPlant, 'id' | 'createdAt' | 'updatedAt'>;

afterEach(() => {
  cleanup();
});

describe('routes', () => {
  it('chuyển hướng "/" sang "/today"', async () => {
    const { router } = await renderAt('/');
    expect(router.state.location.pathname).toBe('/today');
    expect(heading().textContent).toBe('Hôm nay');
  });

  it('trang /settings có tiêu đề "Cài đặt" và document.title tiếng Việt', async () => {
    await renderAt('/settings');
    expect(heading().textContent).toBe('Cài đặt');
    expect(screen.getByRole('heading', { level: 2, name: 'Dữ liệu' })).toBeTruthy();
    expect(screen.queryByText('Tính năng đang được xây dựng.')).toBeNull();
    await waitFor(() => expect(document.title).toBe(`Cài đặt - ${APP_NAME}`));
  });

  // T6: /today là trang thật. Chưa có cây thì có link tới thư viện, không có nút Thêm việc.
  it('trang /today có tiêu đề "Hôm nay", document.title tiếng Việt và CTA khi chưa có cây', async () => {
    await renderAt('/today');
    expect(heading().textContent).toBe('Hôm nay');
    await waitFor(() => expect(document.title).toBe(`Hôm nay - ${APP_NAME}`));
    expect(await screen.findByText('Bạn chưa có cây nào đang trồng.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Chọn cây trong thư viện' }).getAttribute('href')).toBe(
      '/library',
    );
    expect(screen.queryByRole('button', { name: 'Thêm việc' })).toBeNull();
    expect(screen.queryByText('Tính năng đang được xây dựng.')).toBeNull();
  });

  // T5: /my-plants là trang thật (không còn giữ chỗ), vẫn có tiêu đề và document.title tiếng Việt.
  it('trang /my-plants có tiêu đề "Cây của tôi" và document.title tiếng Việt', async () => {
    await renderAt('/my-plants');
    expect(heading().textContent).toBe('Cây của tôi');
    await waitFor(() => expect(document.title).toBe(`Cây của tôi - ${APP_NAME}`));
    expect(await screen.findByText('Bạn chưa có cây nào.')).toBeTruthy();
    expect(activeNavLabel()).toBe('Cây của tôi');
  });

  it('trang /library (T4) có tiêu đề "Thư viện cây" và document.title tiếng Việt', async () => {
    await renderAt('/library');
    expect(heading().textContent).toBe('Thư viện cây');
    await waitFor(() => expect(document.title).toBe(`Thư viện cây - ${APP_NAME}`));
    expect(screen.getAllByTestId('plant-card').length).toBeGreaterThan(0);
  });

  // T5 (FR-26, AC-T5-5f): chi tiết cây của tôi là trang thật; id không tồn tại là 404 của app.
  it('chi tiết cây của tôi: URL /my-plants/<id> của cây vừa tạo hiện h1 = tên cây', async () => {
    const repos = await seenRepositories();
    const plant = await repos.plants.create(PLANT_INPUT);
    await renderAt(`/my-plants/${plant.id}`, repos);
    expect((await screen.findByRole('heading', { level: 1, name: 'Cây thử' })).textContent).toBe(
      'Cây thử',
    );
    await waitFor(() => expect(document.title).toBe(`Cây thử - ${APP_NAME}`));
    expect(activeNavLabel()).toBe('Cây của tôi');
  });

  it.each(['/my-plants/abc', '/my-plants/3f1c2a4e-8b7d-4c1e-9a2b-0d4e5f6a7b8c'])(
    '%s (không có trong repository) hiện trang 404 của app, URL giữ nguyên, có bottom nav',
    async (path) => {
      const { router } = await renderAt(path);
      expect(heading().textContent).toBe('Không tìm thấy trang');
      await waitFor(() => expect(document.title).toBe(`Không tìm thấy trang - ${APP_NAME}`));
      expect(router.state.location.pathname).toBe(path);
      expect(within(nav()).getAllByRole('link')).toHaveLength(4);
      expect(screen.getByRole('link', { name: 'Về trang Hôm nay' })).toBeTruthy();
    },
  );

  it('chi tiết cây thư viện (slug thật) làm mục "Thư viện" active', async () => {
    await renderAt('/library/rau-den');
    expect(heading().textContent).toBe('Rau dền');
    await waitFor(() => expect(document.title).toBe(`Rau dền - ${APP_NAME}`));
    expect(activeNavLabel()).toBe('Thư viện');
  });

  // AC-25 (T4): slug không tồn tại, chưa phát hành hoặc sai hoa thường là 404 của app.
  it.each(['/library/rau-muong', '/library/khong-co', '/library/RAU-DEN'])(
    'URL %s hiện trang 404 của app, URL giữ nguyên, vẫn có bottom nav',
    async (path) => {
      const { router } = await renderAt(path);
      expect(heading().textContent).toBe('Không tìm thấy trang');
      await waitFor(() => expect(document.title).toBe(`Không tìm thấy trang - ${APP_NAME}`));
      expect(router.state.location.pathname).toBe(path);
      expect(within(nav()).getAllByRole('link')).toHaveLength(4);
      expect(screen.getByRole('link', { name: 'Xem thư viện cây' }).getAttribute('href')).toBe(
        '/library',
      );
      const backLink = screen.getByRole('link', { name: 'Về trang Hôm nay' });
      await act(async () => {
        backLink.click();
      });
      expect(router.state.location.pathname).toBe('/today');
    },
  );

  // AC-26/AC-27 (T4), AC-T5-2a: route /my-plants/new nhận cây đã chọn và hiện form tạo cây thật.
  it('/my-plants/new?species=hung-que hiện form của cây đã chọn, mục "Cây của tôi" active', async () => {
    await renderAt('/my-plants/new?species=hung-que');
    expect(heading().textContent).toBe('Trồng cây mới');
    await waitFor(() => expect(document.title).toBe(`Trồng cây mới - ${APP_NAME}`));
    expect(screen.getByText(/Cây đã chọn:/).textContent).toBe('Cây đã chọn: Húng quế');
    expect(screen.queryByText('Form tạo cây đang được xây dựng.')).toBeNull();
    expect((screen.getByLabelText('Tên cây') as HTMLInputElement).value).toBe('Húng quế của tôi');
    expect(screen.getByRole('link', { name: 'Huỷ' }).getAttribute('href')).toBe(
      '/library/hung-que',
    );
    expect(screen.getByRole('link', { name: 'Đổi cây' }).getAttribute('href')).toBe('/library');
    expect(activeNavLabel()).toBe('Cây của tôi');
  });

  it.each([
    '/my-plants/new',
    '/my-plants/new?species=',
    '/my-plants/new?species=rau-muong',
    '/my-plants/new?species=RAU-DEN',
  ])('%s: chưa chọn cây, có link "Xem thư viện cây", không phải 404', async (path) => {
    await renderAt(path);
    expect(heading().textContent).toBe('Trồng cây mới');
    expect(screen.getByText('Chưa chọn cây hoặc cây không có trong thư viện.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Xem thư viện cây' }).getAttribute('href')).toBe(
      '/library',
    );
    expect(screen.queryByText('Không tìm thấy trang')).toBeNull();
    expect(screen.queryByLabelText('Tên cây')).toBeNull();
  });

  // FR-47: route sửa mới; /my-plants/a/b (không phải edit) vẫn là 404.
  it('/my-plants/<id>/edit của cây có thật hiện trang "Sửa cây", mục "Cây của tôi" active', async () => {
    const repos = await seenRepositories();
    const plant = await repos.plants.create(PLANT_INPUT);
    await renderAt(`/my-plants/${plant.id}/edit`, repos);
    expect((await screen.findByRole('heading', { level: 1, name: 'Sửa cây' })).textContent).toBe(
      'Sửa cây',
    );
    await waitFor(() => expect(document.title).toBe(`Sửa cây - ${APP_NAME}`));
    expect(activeNavLabel()).toBe('Cây của tôi');
  });

  // T7 (FR-2, AC-T7-4j): trang ghi và sửa nhật ký.
  it('trang ghi và sửa nhật ký: h1, title, mục "Cây của tôi" active; mục của cây khác là 404', async () => {
    const repos = await seenRepositories();
    const plant = await repos.plants.create(PLANT_INPUT);
    const other = await repos.plants.create({ ...PLANT_INPUT, name: 'Cây khác' });
    const entry = await repos.journal.create({
      plantId: plant.id,
      date: '2026-12-01',
      note: 'Ghi chú',
      heightCm: null,
      photoIds: [],
      stageKey: null,
    });
    const missing = '3f1c2a4e-8b7d-4c1e-9a2b-0d4e5f6a7b8c';
    for (const [path, title] of [
      [`/my-plants/${plant.id}/journal/new`, 'Ghi nhật ký'],
      [`/my-plants/${plant.id}/journal/${entry.id}/edit`, 'Sửa nhật ký'],
      [`/my-plants/${missing}/journal/new`, 'Không tìm thấy trang'],
      [`/my-plants/${plant.id}/journal/${missing}/edit`, 'Không tìm thấy trang'],
      [`/my-plants/${other.id}/journal/${entry.id}/edit`, 'Không tìm thấy trang'],
      [`/my-plants/${plant.id}/journal`, 'Không tìm thấy trang'],
    ] as const) {
      await renderAt(path, repos);
      expect(heading().textContent).toBe(title);
      await waitFor(() => expect(document.title).toBe(`${title} - ${APP_NAME}`));
      expect(activeNavLabel()).toBe('Cây của tôi');
      cleanup();
    }
  });

  it.each(['/khong-ton-tai', '/abc/xyz', '/today/abc', '/my-plants/a/b', '/my-plants/abc/edit'])(
    'URL %s hiện trang 404 của app, vẫn có bottom nav',
    async (path) => {
      const { router } = await renderAt(path);
      expect(heading().textContent).toBe('Không tìm thấy trang');
      await waitFor(() => expect(document.title).toBe(`Không tìm thấy trang - ${APP_NAME}`));
      expect(within(nav()).getAllByRole('link')).toHaveLength(4);

      const backLink = screen.getByRole('link', { name: 'Về trang Hôm nay' });
      await act(async () => {
        backLink.click();
      });
      expect(router.state.location.pathname).toBe('/today');
    },
  );
});
