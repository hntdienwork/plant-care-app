import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../app/routes';
import { WelcomeGate } from '../../app/WelcomeGate';
import {
  createInMemoryRepositories,
  RepositoriesProvider,
  type DataRepositories,
  type NewUserPlant,
} from '../../data';
import { DataRefreshProvider } from './DataRefreshProvider';
import { changeDataMark } from './local-flags';

const PLANT: NewUserPlant = {
  speciesSlug: 'rau-den',
  name: 'Cây cũ',
  startDate: '2026-12-01',
  plantingMethod: 'm',
  location: null,
  coverPhotoId: null,
  currentStageKey: 'gieo-uom',
  stageEnteredOn: '2026-12-01',
  status: 'active',
  endReason: null,
  endedOn: null,
};
const NOTICE = 'Dữ liệu vừa được thay đổi ở tab khác.';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function renderApp(path = '/my-plants') {
  const repos = createInMemoryRepositories();
  await repos.settings.update({ welcomeSeenAt: '2026-12-01T00:00:00.000Z' });
  await repos.plants.create(PLANT);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <RepositoriesProvider repositories={repos}>
      <DataRefreshProvider>
        <WelcomeGate>
          <RouterProvider router={router} />
        </WelcomeGate>
      </DataRefreshProvider>
    </RepositoriesProvider>,
  );
  await screen.findByText('Cây cũ');
  return repos;
}

/** Tab khác thay toàn bộ kho và đổi dấu hiệu. jsdom không bắn `storage` trong cùng cửa sổ, như tab bị đóng băng. */
async function replaceElsewhere(repos: DataRepositories) {
  const snapshot = await repos.backup.readAll();
  await repos.backup.replaceAll({
    ...snapshot,
    plants: snapshot.plants.map((plant) => ({ ...plant, name: 'Cây mới' })),
  });
  changeDataMark();
}
const fire = (target: EventTarget, type: string) =>
  act(async () => {
    target.dispatchEvent(new Event(type));
  });

describe('AC-T8-5c: tab khác thay hoặc xoá dữ liệu', () => {
  it.each([
    ['đang chạy (storage)', window, 'storage'],
    ['bị đóng băng, mở lại (visibilitychange)', document, 'visibilitychange'],
    ['quay lại từ bộ nhớ đệm trang (pageshow)', window, 'pageshow'],
  ])('tab %s: dựng lại từ dữ liệu mới, có thông báo, đúng một lần', async (_l, target, type) => {
    const repos = await renderApp();
    await replaceElsewhere(repos);
    const reads = vi.spyOn(repos.settings, 'get');
    await fire(target, type);
    expect(await screen.findByText('Cây mới')).toBeTruthy();
    expect(screen.queryByText('Cây cũ')).toBeNull();
    expect(await screen.findByText(NOTICE)).toBeTruthy();
    const count = reads.mock.calls.length;
    await fire(window, 'pageshow');
    await fire(window, 'storage');
    // Không dựng lại lần nữa: WelcomeGate không đọc lại Settings.
    expect(reads.mock.calls.length).toBe(count);
  });

  it('dấu hiệu không đổi thì không dựng lại', async () => {
    const repos = await renderApp();
    const reads = vi.spyOn(repos.settings, 'get');
    await fire(document, 'visibilitychange');
    await fire(window, 'storage');
    expect(reads).not.toHaveBeenCalled();
    expect(screen.queryByText(NOTICE)).toBeNull();
  });

  it('xoá toàn bộ: về màn chào mừng kèm thông báo; bấm Bắt đầu thì thông báo không hiện lại', async () => {
    const repos = await renderApp();
    await repos.backup.clearAll();
    changeDataMark();
    await fire(window, 'storage');
    const start = await screen.findByRole('button', { name: 'Bắt đầu' });
    expect(screen.getByRole('status').textContent).toBe(NOTICE);
    await act(async () => start.click());
    expect(await screen.findByText('Bạn chưa có cây nào.')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText(NOTICE)).toBeNull());
  });
});
