import { expect, test } from './fixtures';
import {
  browserToday,
  createPlantViaHook,
  waitForRepositories,
  type E2eWindow,
} from './data-helpers';
import { APP_NAME, mainNav } from './helpers';
import {
  addDays,
  createViaForm,
  expectNoHorizontalScroll,
  h1,
  minDays,
  readPlant,
  stage,
  vnDate,
} from './t5-helpers';

// Trang chi tiết /my-plants/:plantId (AC-T5-5).

const progress = (page: import('@playwright/test').Page) =>
  page.locator('[data-section="progress"]');

test.describe('Trang chi tiết (AC-T5-5)', () => {
  test('AC-T5-5a: rau-den bắt đầu hôm nay-30 (giai đoạn đề xuất)', async ({ page }) => {
    await page.goto('/my-plants');
    const today = await browserToday(page);
    await createViaForm(page, 'rau-den', { startDate: addDays(today, -30), name: 'Dền ban công' });
    const s2 = stage('rau-den', 'cay-den-lua-dau');

    await expect(h1(page)).toHaveText('Dền ban công');
    await expect(page).toHaveTitle(`Dền ban công - ${APP_NAME}`);
    await expect(progress(page).locator('[data-stage-name]')).toHaveText(s2.name);
    await expect(progress(page).getByText('Giai đoạn 2/3')).toBeVisible();
    await expect(progress(page).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '67');
    await expect(progress(page).locator('[data-day-count]')).toHaveText('Ngày thứ 31');
    await expect(progress(page).locator('[data-expected]')).toHaveText(
      `Dự kiến chuyển giai đoạn: từ ${vnDate(addDays(today, 20))} đến ${vnDate(addDays(today, 25))}`,
    );
    const guide = page.locator('[data-section="guide"]');
    await expect(guide.getByRole('heading', { name: 'Dấu hiệu chuyển giai đoạn' })).toBeVisible();
    await expect(guide.locator('[data-completion-signs] li')).toHaveText(s2.completionSigns);
    await expect(guide.locator('[data-stage-steps] > li')).toHaveCount(s2.steps.length);
    for (const name of ['Chuyển giai đoạn', 'Ghi nhật ký', 'Kết thúc', 'Xoá']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Sửa', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Xem nguồn tham khảo' })).toHaveAttribute(
      'href',
      /^\/library\/rau-den(#.*)?$/,
    );
    await expectNoHorizontalScroll(page);

    // Nội dung cuối trang không bị bottom nav che.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const last = page.locator('[data-section="upcoming"]');
    const box = await last.boundingBox();
    const nav = await mainNav(page).boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(nav!.y + 0.5);
  });

  test('AC-T5-5b: hung-que giai đoạn 2 -> một ngày dự kiến; rau-den giai đoạn cuối -> không có, nút chuyển vô hiệu', async ({
    page,
  }) => {
    await page.goto('/my-plants');
    await waitForRepositories(page);
    const today = await browserToday(page);
    const hq = await createPlantViaHook(page, {
      speciesSlug: 'hung-que',
      plantingMethod: 'gieo-uom-roi-trong',
      startDate: addDays(today, -20),
      currentStageKey: 'trong-den-lua-dau',
      stageEnteredOn: today,
    });
    const last = await createPlantViaHook(page, {
      startDate: addDays(today, -60),
      currentStageKey: 'thu-hoach-hai-tia',
      stageEnteredOn: addDays(today, -10),
    });

    await page.goto(`/my-plants/${hq}`);
    await expect(progress(page).locator('[data-expected]')).toHaveText(
      `Dự kiến chuyển giai đoạn: ${vnDate(addDays(today, 30))}`,
    );

    await page.goto(`/my-plants/${last}`);
    await expect(progress(page).locator('[data-stage-name]')).toHaveText(
      stage('rau-den', 'thu-hoach-hai-tia').name,
    );
    await expect(page.getByText(/Dự kiến chuyển giai đoạn/)).toHaveCount(0);
    await expect(progress(page).locator('[data-last-stage]')).toHaveText('Đây là giai đoạn cuối.');
    // T6: giai đoạn cuối không có việc kiểm tra nên "Việc sắp tới" vẫn rỗng.
    await expect(page.locator('[data-section="upcoming"]')).toContainText(
      'Chưa có việc nào được lên lịch cho cây này.',
    );
    const button = page.getByRole('button', { name: 'Chuyển giai đoạn' });
    await expect(button).toBeDisabled();
    await expect(page.locator('[data-transition-reason]')).toHaveText('Đây là giai đoạn cuối.');
  });

  test('AC-T5-5d: việc sắp tới chỉ có việc kiểm tra giai đoạn (T6), ghi chú tưới; seed 7 việc -> đúng 5 việc pending từ hôm nay', async ({
    page,
  }) => {
    const id = await createViaForm(page, 'ot');
    const upcoming = page.locator('[data-section="upcoming"]');
    // T6: cây mới có việc kiểm tra chuyển giai đoạn, hạn tính từ dữ liệu.
    await expect(upcoming.locator('[data-upcoming-tasks] > li')).toHaveCount(1);
    await expect(upcoming.locator('[data-due]')).toHaveText(
      vnDate(addDays(await browserToday(page), minDays(stage('ot', 'gieo-uom')))),
    );
    const water = page.locator('[data-section="water"]');
    expect(readPlant('ot').water.frequency).toBeUndefined();
    await expect(water.locator('[data-note]')).toHaveText(
      'Chưa có lịch tưới tự động cho cây này. Xem cách tưới trong trang thư viện.',
    );
    expect(await water.innerText()).not.toMatch(/\d/);

    const today = await browserToday(page);
    await page.evaluate(
      async ({ id, today, days }) => {
        const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
        const base = {
          plantId: id,
          templateId: null,
          stageKey: 'gieo-uom',
          type: 'other',
          origin: 'user',
        };
        await repos.careTasks.createMany([
          { ...base, title: 'Việc hôm nay', dueDate: today, status: 'pending', completedAt: null },
          {
            ...base,
            title: 'Việc hôm qua',
            dueDate: days[0],
            status: 'pending',
            completedAt: null,
          },
          { ...base, title: 'Việc +4', dueDate: days[4], status: 'pending', completedAt: null },
          { ...base, title: 'Việc +1', dueDate: days[1], status: 'pending', completedAt: null },
          { ...base, title: 'Việc +3', dueDate: days[3], status: 'pending', completedAt: null },
          { ...base, title: 'Việc +2', dueDate: days[2], status: 'pending', completedAt: null },
          {
            ...base,
            title: 'Việc đã xong',
            dueDate: days[1],
            status: 'done',
            completedAt: new Date().toISOString(),
          },
        ]);
      },
      {
        id,
        today,
        days: [
          addDays(today, -1),
          addDays(today, 1),
          addDays(today, 2),
          addDays(today, 3),
          addDays(today, 4),
        ],
      },
    );
    await page.reload();
    const items = upcoming.locator('[data-upcoming-tasks] > li');
    await expect(items).toHaveCount(5);
    await expect(items.locator('span').first()).toHaveText('Việc hôm nay');
    await expect(items.nth(0).locator('[data-due]')).toHaveText('Hôm nay');
    await expect(items.locator('span:not([data-due])')).toHaveText([
      'Việc hôm nay',
      'Việc +1',
      'Việc +2',
      'Việc +3',
      'Việc +4',
    ]);
    await expect(items.nth(1).locator('[data-due]')).toHaveText(vnDate(addDays(today, 1)));
    await expect(upcoming).not.toContainText('Việc hôm qua');
    await expect(upcoming).not.toContainText('Việc đã xong');
    for (const name of ['Xong', 'Bỏ qua', 'Dời']) {
      await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
    }
  });

  // T7: nút đã hoạt động. Vẫn giữ ý "chưa Lưu thì không ghi dữ liệu".
  test('AC-T5-5e: "Ghi nhật ký" bấm được, mở trang ghi, chưa Lưu thì không ghi dữ liệu', async ({
    page,
  }) => {
    const id = await createViaForm(page, 'hung-que');
    const button = page.getByRole('button', { name: 'Ghi nhật ký' });
    await expect(button).toBeEnabled();
    await expect(page.getByText('Tính năng nhật ký đang được xây dựng.')).toHaveCount(0);
    await button.click();
    await expect(page).toHaveURL(new RegExp(`/my-plants/${id}/journal/new$`));
    const journal = await page.evaluate(
      (id) => (window as E2eWindow).__PLANT_CARE_E2E__!.journal.listByPlant(id),
      id,
    );
    expect(journal).toEqual([]);
  });

  for (const path of ['/my-plants/abc', '/my-plants/3f1c2a4e-8b7d-4c1e-9a2b-0d4e5f6a7b8c']) {
    test(`AC-T5-5f: ${path} là 404 của app, kể cả khi tải lại`, async ({ page }) => {
      for (const action of ['goto', 'reload'] as const) {
        if (action === 'goto') await page.goto(path);
        else await page.reload();
        await expect(h1(page)).toHaveText('Không tìm thấy trang');
        await expect(page).toHaveTitle(`Không tìm thấy trang - ${APP_NAME}`);
        await expect(page.getByRole('link', { name: 'Về trang Hôm nay' })).toBeVisible();
        await expect(mainNav(page).getByRole('link')).toHaveCount(4);
        expect(new URL(page.url()).pathname).toBe(path);
      }
    });
  }
});
