import { expect, test, type Page } from './fixtures';
import {
  browserToday,
  createPhotoViaHook,
  createPlantViaHook,
  seedSampleData,
  waitForRepositories,
} from './data-helpers';
import { APP_NAME, mainNav } from './helpers';
import {
  addDays,
  cards,
  dialog,
  expectNoHorizontalScroll,
  expectTouchTarget,
  h1,
  readPlant,
  stage,
  vnDate,
} from './t5-helpers';

// Danh sách /my-plants (AC-T5-4), cây không còn trong thư viện (AC-T5-4f), hiệu năng (AC-T5-16).

const tab = (page: Page, name: string) => page.getByRole('tab', { name });

test.describe('Danh sách /my-plants (AC-T5-4)', () => {
  test('AC-T5-4a: chưa có cây -> trạng thái rỗng ở cả 2 tab, CTA tới /library', async ({
    page,
  }) => {
    await page.goto('/my-plants');
    await expect(h1(page)).toHaveText('Cây của tôi');
    await expect(page).toHaveTitle(`Cây của tôi - ${APP_NAME}`);
    await expect(tab(page, 'Đang trồng')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Bạn chưa có cây nào.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Thêm cây' })).toHaveAttribute('href', '/library');
    await expectNoHorizontalScroll(page);

    await tab(page, 'Lịch sử').click();
    await expect(page).toHaveURL(/\/my-plants\?tab=lich-su$/);
    await expect(page.getByText('Chưa có cây nào đã kết thúc.')).toBeVisible();

    await tab(page, 'Đang trồng').click();
    await page.getByRole('link', { name: 'Chọn cây trong thư viện' }).click();
    await expect(page).toHaveURL(/\/library$/);
  });

  test('AC-T5-4b/4c: 2 cây đang trồng (1 có ảnh) và 1 cây đã kết thúc', async ({ page }) => {
    await page.goto('/my-plants');
    await waitForRepositories(page);
    const today = await browserToday(page);
    const photoId = await createPhotoViaHook(page);
    const older = await createPlantViaHook(page, {
      name: 'Rau dền có ảnh',
      startDate: addDays(today, -30),
      currentStageKey: 'cay-den-lua-dau',
      stageEnteredOn: addDays(today, -5),
      coverPhotoId: photoId,
      location: 'Ban công',
    });
    // Cách nhau vài ms để createdAt khác nhau (thứ tự "mới tạo trước").
    await page.waitForTimeout(20);
    const ended = await createPlantViaHook(page, {
      name: 'Cây đã thu',
      startDate: addDays(today, -20),
      status: 'harvested',
      endedOn: addDays(today, -1),
    });
    await page.waitForTimeout(20);
    const newer = await createPlantViaHook(page, {
      name: 'Ớt không ảnh',
      speciesSlug: 'ot',
      plantingMethod: 'gieo-uom-roi-trong',
      currentStageKey: 'gieo-uom',
    });

    await page.reload();
    await expect(cards(page)).toHaveCount(2);
    await expect(cards(page).nth(0)).toHaveAttribute('data-plant-id', newer);
    await expect(cards(page).nth(1)).toHaveAttribute('data-plant-id', older);

    const ot = readPlant('ot');
    const first = cards(page).nth(0);
    await expect(first.locator('[data-plant-name]')).toHaveText('Ớt không ảnh');
    await expect(first.locator('[data-species-name]')).toHaveText(ot.name);
    await expect(first.locator('[data-stage-name]')).toHaveText(stage('ot', 'gieo-uom').name);
    await expect(first.locator('[data-day-count]')).toHaveText('Ngày thứ 1');
    await expect(first.locator('svg[data-illustration-ref="ot"]')).toHaveCount(1);
    await expect(first.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
    await expect(first.getByText('Giai đoạn 1/4')).toBeVisible();

    const second = cards(page).nth(1);
    await expect(second.locator('[data-plant-name]')).toHaveText('Rau dền có ảnh');
    await expect(second.locator('[data-species-name]')).toHaveText(readPlant('rau-den').name);
    await expect(second.locator('[data-stage-name]')).toHaveText(
      stage('rau-den', 'cay-den-lua-dau').name,
    );
    await expect(second.locator('[data-day-count]')).toHaveText('Ngày thứ 31');
    await expect(second.getByRole('img', { name: 'Ảnh của Rau dền có ảnh' })).toBeVisible();
    await expect(second.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '67');
    await expect(second.getByText('Giai đoạn 2/3')).toBeVisible();
    await expectNoHorizontalScroll(page);
    if (test.info().project.name === 'mobile-360') {
      await expectTouchTarget(first, 'thẻ cây');
      await expectTouchTarget(tab(page, 'Lịch sử'), 'tab Lịch sử');
    }

    // Tab Lịch sử.
    await tab(page, 'Lịch sử').click();
    await expect(page).toHaveURL(/\/my-plants\?tab=lich-su$/);
    await expect(cards(page)).toHaveCount(1);
    const endedCard = cards(page).first();
    await expect(endedCard).toHaveAttribute('data-plant-id', ended);
    await expect(endedCard.locator('[data-status-label]')).toHaveText('Đã thu hoạch');
    await expect(endedCard.locator('[data-ended-on]')).toHaveText(
      `Kết thúc ngày ${vnDate(addDays(today, -1))}`,
    );
    await expect(endedCard.getByRole('progressbar')).toHaveCount(0);
    await expectNoHorizontalScroll(page);
    await page.reload();
    await expect(tab(page, 'Lịch sử')).toHaveAttribute('aria-selected', 'true');
    await expect(cards(page)).toHaveCount(1);

    await page.goto('/my-plants?tab=xyz');
    await expect(tab(page, 'Đang trồng')).toHaveAttribute('aria-selected', 'true');
    await expect(cards(page)).toHaveCount(2);

    await cards(page).nth(1).click();
    await expect(page).toHaveURL(new RegExp(`/my-plants/${older}$`));
    await expect(h1(page)).toHaveText('Rau dền có ảnh');
    await expect(mainNav(page).getByRole('link', { name: 'Cây của tôi' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('AC-T5-4f: cây seed rau-muong (không có trong thư viện) hiện được, không crash, xoá được', async ({
    page,
  }) => {
    await page.goto('/my-plants');
    await waitForRepositories(page);
    const ids = await seedSampleData(page);
    await page.reload();
    const note = 'Không tìm thấy thông tin của loại cây này trong thư viện.';
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).first()).toContainText('Rau muống ban công');
    await expect(cards(page).first()).toContainText(note);

    await cards(page).first().click();
    await expect(h1(page)).toHaveText('Rau muống ban công');
    await expect(page.getByText(note).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kết thúc' })).toBeEnabled();
    await page.getByRole('button', { name: 'Xoá' }).click();
    await dialog(page).getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
    await expect(page).toHaveURL(/\/my-plants$/);
    await expect(page.getByText('Đã xoá cây Rau muống ban công.')).toBeVisible();
    await page.goto(`/my-plants/${ids.plantId}`);
    await expect(h1(page)).toHaveText('Không tìm thấy trang');
  });

  test('AC-T5-16: 20 cây, /my-plants hiện đủ 20 thẻ trong < 1s', async ({ page }) => {
    await page.goto('/today');
    await waitForRepositories(page);
    for (let i = 0; i < 20; i++) await createPlantViaHook(page, { name: `Cây số ${i + 1}` });
    await expect(h1(page)).toHaveText('Hôm nay');
    const start = Date.now();
    await mainNav(page).getByRole('link', { name: 'Cây của tôi' }).click();
    await expect(cards(page)).toHaveCount(20);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(1000);
  });
});
