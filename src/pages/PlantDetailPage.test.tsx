import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPlant } from '../content/library';
import { createInMemoryRepositories, DataError, RepositoriesProvider } from '../data';
import { createPlant, transitionStage } from '../features/my-plants/plant-service';
import { ScheduleProvider } from '../features/schedule/ScheduleProvider';
import { todayLocalDate } from '../lib/today';
import { PlantDetailPage } from './PlantDetailPage';

afterEach(cleanup);

const species = getPlant('ot')!;
const [first, second, third] = species.stages;

async function openTransitionDialog() {
  const repos = createInMemoryRepositories();
  const today = todayLocalDate();
  const plant = await createPlant(
    repos,
    {
      speciesSlug: species.slug,
      name: 'Ớt',
      startDate: today,
      plantingMethod: species.plantingMethods[0]!.key,
      location: null,
      currentStageKey: first!.key,
      stageEnteredOn: today,
      photo: null,
    },
    { species, today },
  );
  const router = createMemoryRouter(
    [
      {
        path: '/my-plants/:plantId',
        element: (
          <ScheduleProvider>
            <PlantDetailPage />
          </ScheduleProvider>
        ),
      },
    ],
    { initialEntries: [`/my-plants/${plant.id}`] },
  );
  render(
    <RepositoriesProvider repositories={repos}>
      <RouterProvider router={router} />
    </RepositoriesProvider>,
  );
  await waitFor(() => expect(stageName()).toBe(first!.name));
  fireEvent.click(screen.getByRole('button', { name: 'Chuyển giai đoạn' }));
  /** Chuyển giai đoạn ở nơi khác: ghi thẳng vào kho, trang đang mở không biết. */
  const moveElsewhere = () => transitionStage(repos, plant.id, species.stages, today, { species });
  return { repos, plant, moveElsewhere };
}

const stageName = () => document.querySelector('[data-stage-name]')?.textContent;
const confirm = async () => {
  await act(async () => {
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Chuyển' }));
  });
};

describe('hộp thoại chuyển giai đoạn ở trang chi tiết', () => {
  it('tab khác đã chuyển: báo lỗi, trang đọc lại dữ liệu, bấm lại không nhảy thêm giai đoạn', async () => {
    const { repos, plant, moveElsewhere } = await openTransitionDialog();
    await moveElsewhere();
    expect(stageName()).toBe(first!.name);

    for (let i = 0; i < 2; i++) {
      await confirm();
      await waitFor(() => expect(stageName()).toBe(second!.name));
      expect(screen.getByRole('alert').textContent).toMatch(/đã được chuyển giai đoạn ở nơi khác/);
      // Hộp thoại vẫn nói về lần chuyển đã bị từ chối, không tự đổi sang giai đoạn sau.
      expect(screen.getByRole('dialog').textContent).toContain(
        `Chuyển sang giai đoạn ${second!.name}?`,
      );
      expect((await repos.plants.getById(plant.id))!.currentStageKey).toBe(second!.key);
    }

    // Đóng rồi mở lại thì đúng giai đoạn kế tiếp của dữ liệu mới.
    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
    fireEvent.click(screen.getByRole('button', { name: 'Chuyển giai đoạn' }));
    expect(screen.getByRole('dialog').textContent).toContain(
      `Chuyển sang giai đoạn ${third!.name}?`,
    );
  });

  it('lỗi lưu: báo lỗi, giữ nguyên giai đoạn, bấm lại thì chuyển được', async () => {
    const { repos } = await openTransitionDialog();
    vi.spyOn(repos.plants, 'update').mockRejectedValueOnce(
      new DataError('STORAGE_UNAVAILABLE', 'x'),
    );
    await confirm();
    expect(screen.getByRole('alert').textContent).toMatch(/Không lưu được thay đổi/);
    expect(stageName()).toBe(first!.name);
    await confirm();
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(stageName()).toBe(second!.name));
  });
});
