import { expect, test, type Page } from './fixtures';
import {
  browserToday,
  createPlantViaHook,
  waitForRepositories,
  type E2eWindow,
} from './data-helpers';
import { collectProblems, mainNav } from './helpers';
import {
  addDays,
  createViaForm,
  dialog,
  expectNoHorizontalScroll,
  expectTouchTarget,
  h1,
} from './t5-helpers';
import {
  action,
  badge,
  group,
  notices,
  seedTasks,
  taskItem,
  tasksOf,
  undoButtons,
} from './t6-helpers';

// Ngày và múi giờ (AC-T6-4), phi chức năng (AC-T6-10 đến 12).

const titles = (page: Page, name: 'overdue' | 'today') =>
  group(page, name).locator('[data-task-title]');

async function seedAround(page: Page) {
  await page.goto('/today');
  await waitForRepositories(page);
  const id = await createPlantViaHook(page, { startDate: '2026-12-31' });
  await seedTasks(page, id, [
    { title: 'Việc 31/12', dueDate: '2026-12-31' },
    { title: 'Việc 01/01', dueDate: '2027-01-01' },
  ]);
  await page.reload();
  return id;
}

const INSTANT = new Date('2026-12-31T17:30:00Z');

test.describe('AC-T6-4a: Asia/Ho_Chi_Minh, 00:30 ngày 01/01/2027', () => {
  test.use({ timezoneId: 'Asia/Ho_Chi_Minh' });
  test('việc 01/01 ở Hôm nay, việc 31/12 ở Quá hạn', async ({ page }) => {
    await page.clock.install({ time: INSTANT });
    await seedAround(page);
    await expect(titles(page, 'today')).toHaveText(['Việc 01/01']);
    await expect(titles(page, 'overdue')).toHaveText(['Việc 31/12']);
  });
});

test.describe('AC-T6-4b: cùng thời điểm, UTC', () => {
  test.use({ timezoneId: 'UTC' });
  test('việc 31/12 ở Hôm nay, dueDate lưu không đổi', async ({ page }) => {
    await page.clock.install({ time: INSTANT });
    const id = await seedAround(page);
    await expect(titles(page, 'today')).toHaveText(['Việc 31/12']);
    await expect(group(page, 'overdue')).toHaveCount(0);
    const users = (await tasksOf(page, id)).filter((t) => t.origin === 'user');
    expect(users.map((t) => t.dueDate)).toEqual(['2026-12-31', '2027-01-01']);
  });
});

test('AC-T6-4c: app đang mở qua nửa đêm: danh sách, badge và trang chi tiết tự cập nhật, không tải lại', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 31, 23, 59) });
  const id = await seedAround(page);
  await expect(titles(page, 'today')).toHaveText(['Việc 31/12']);
  await expect(badge(page)).toHaveText('1');
  await page.evaluate(() => {
    (window as unknown as Record<string, unknown>)['__sameDocument'] = true;
  });
  await page.clock.runFor(90_000);
  await expect(titles(page, 'today')).toHaveText(['Việc 01/01']);
  await expect(titles(page, 'overdue')).toHaveText(['Việc 31/12']);
  await expect(badge(page)).toHaveText('2');

  // Trang chi tiết: đi bằng link trong app, qua nửa đêm kế tiếp.
  await taskItem(page, 'Việc 01/01').getByRole('button', { expanded: false }).click();
  await page.getByRole('link', { name: 'Xem chi tiết cây' }).click();
  await expect(page).toHaveURL(new RegExp(id));
  await expect(page.locator('[data-day-count]')).toHaveText('Ngày thứ 2');
  await page.clock.fastForward(24 * 60 * 60 * 1000);
  await expect(page.locator('[data-day-count]')).toHaveText('Ngày thứ 3');
  await expect(page.locator('[data-overdue-count]')).toContainText('Có 2 việc quá hạn.');
  expect(
    await page.evaluate(() => (window as unknown as Record<string, unknown>)['__sameDocument']),
  ).toBe(true);
});

test('AC-T6-10: 20 cây, 300 việc: /today hiện dữ liệu dưới 1 giây', async ({ page }) => {
  await page.goto('/library');
  await waitForRepositories(page);
  const today = await browserToday(page);
  for (let i = 0; i < 20; i++) await createPlantViaHook(page, { name: `Cây ${i}` });
  await page.evaluate(
    async (dates) => {
      const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
      const plants = await repos.plants.list();
      await repos.careTasks.createMany(
        Array.from({ length: 300 }, (_, i) => ({
          plantId: plants[i % 20]!.id,
          templateId: null,
          stageKey: null,
          type: 'other',
          title: `Việc ${i}`,
          dueDate: dates[i % dates.length],
          status: 'pending',
          completedAt: null,
          origin: 'user',
        })),
      );
    },
    [addDays(today, -1), today, addDays(today, 1)],
  );
  await page.reload();
  await expect(badge(page)).toHaveText('99+');
  const elapsed = await page.evaluate(async () => {
    const start = performance.now();
    document.querySelector<HTMLAnchorElement>('nav a[href="/today"]')!.click();
    while (document.querySelectorAll('li[data-task-id]').length < 200) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (performance.now() - start > 5000) break;
    }
    return performance.now() - start;
  });
  await expect(page.locator('li[data-task-id]')).toHaveCount(200);
  expect(elapsed).toBeLessThan(1000);
});

test('AC-T6-11: tên dài không cuộn ngang, vùng chạm đủ lớn, thông báo không che bottom nav', async ({
  page,
}) => {
  await page.goto('/today');
  await waitForRepositories(page);
  const today = await browserToday(page);
  const long = await createPlantViaHook(page, { name: 'W'.repeat(50) });
  await seedTasks(page, long, [
    { title: 'M'.repeat(100), dueDate: today },
    { title: 'Việc trễ', dueDate: addDays(today, -1) },
    { title: 'Việc mai', dueDate: addDays(today, 1) },
  ]);
  await page.reload();
  const item = taskItem(page, 'M'.repeat(100));
  await expect(item).toHaveCount(1);
  await expectNoHorizontalScroll(page);
  for (const button of await page.locator('main button').all()) {
    await expectTouchTarget(button, (await button.innerText()).slice(0, 30));
  }
  await item.getByRole('button', { expanded: false }).click();
  await expectNoHorizontalScroll(page);
  await page.getByRole('button', { name: 'Thêm việc' }).click();
  await expectNoHorizontalScroll(page);
  for (const control of await dialog(page).locator('input, select, button').all()) {
    await expectTouchTarget(control, 'trường trong hộp thoại');
  }
  const panel = (await dialog(page).boundingBox())!;
  expect(panel.x + panel.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await dialog(page).getByRole('button', { name: 'Huỷ' }).click();

  await action(item, 'Xong').click();
  await expect(undoButtons(page)).toBeVisible();
  await expectTouchTarget(undoButtons(page), 'Hoàn tác');
  await expectNoHorizontalScroll(page);
  // Chữ bị cắt đúng 3 dòng, không lộ dòng thứ 4 trong phần đệm.
  const lines = await notices(page)
    .locator('p')
    .evaluate((p) => p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight));
  expect(lines).toBeLessThanOrEqual(3.01);
  const notice = (await notices(page).boundingBox())!;
  const nav = (await mainNav(page).boundingBox())!;
  expect(notice.y + notice.height).toBeLessThanOrEqual(nav.y);
  expect(notice.x).toBeGreaterThanOrEqual(0);
  expect(notice.x + notice.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test('AC-T6-12: tạo cây, thêm việc, Xong, hoàn tác, chuyển giai đoạn: console sạch, không request ra ngoài', async ({
  page,
  baseURL,
}) => {
  const problems = collectProblems(page);
  const external: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.origin !== new URL(baseURL!).origin && !['data:', 'blob:'].includes(url.protocol)) {
      external.push(req.url());
    }
  });
  const id = await createViaForm(page, 'hung-que');
  await mainNav(page).getByRole('link', { name: 'Hôm nay' }).click();
  await expect(h1(page)).toHaveText('Hôm nay');
  await page.getByRole('button', { name: 'Thêm việc' }).click();
  await dialog(page).getByLabel('Tên việc').fill('Mua chậu');
  await dialog(page).getByRole('button', { name: 'Lưu' }).click();
  await action(taskItem(page, 'Mua chậu'), 'Xong').click();
  await expect(taskItem(page, 'Mua chậu')).toHaveCount(0);
  await undoButtons(page).click();
  await expect(taskItem(page, 'Mua chậu')).toHaveCount(1);
  await page.goto(`/my-plants/${id}`);
  await page.getByRole('button', { name: 'Chuyển giai đoạn' }).click();
  await dialog(page).getByRole('button', { name: 'Chuyển' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(badge(page)).toHaveText('1');
  await page.waitForLoadState('networkidle');
  expect(problems).toEqual([]);
  expect(external).toEqual([]);
});
