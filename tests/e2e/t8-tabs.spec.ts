import { expect, test, type Page } from './fixtures';
import { createPlantViaHook, seedSampleData, waitForRepositories } from './data-helpers';
import { collectProblems } from './helpers';
import { expectNoHorizontalScroll, expectTouchTarget, h1 } from './t5-helpers';
import { badge } from './t6-helpers';
import { noteField, openNewEntry } from './t7-helpers';
import {
  backUp,
  backupButton,
  clearAll,
  dumpStore,
  jsonFile,
  fileInput,
  makeBackup,
  openSettings,
  restore,
  restoreButton,
} from './t8-helpers';

// Nhiều tab (AC-T8-5c) và banner nhắc sao lưu (AC-T8-7b).

const CHANGED = 'Dữ liệu vừa được thay đổi ở tab khác.';
const banner = (page: Page) => page.locator('[data-backup-reminder]');

for (const place of ['today', 'detail', 'form'] as const) {
  test(`AC-T8-5c: tab B ở ${place}: tự đổi theo khôi phục và xoá ở tab A, không tải lại trang`, async ({
    page,
    context,
  }) => {
    await page.goto('/today');
    await waitForRepositories(page);
    const oldPlant = await createPlantViaHook(page, { name: 'Cây cũ' });

    const other = await context.newPage();
    const problems = collectProblems(page);
    const otherProblems = collectProblems(other);
    if (place === 'today') await other.goto('/today');
    if (place === 'detail') await other.goto(`/my-plants/${oldPlant}`);
    if (place === 'form') {
      await openNewEntry(other, oldPlant);
      await noteField(other).fill('Đang gõ dở');
    } else {
      await expect(other.getByText('Cây cũ').first()).toBeVisible();
    }
    let loads = 0;
    other.on('load', () => (loads += 1));
    await other.evaluate(() => {
      (window as unknown as { __sameDocument: boolean }).__sameDocument = true;
    });

    await openSettings(page);
    const { backup } = makeBackup();
    await restore(page, backup);
    await expect(other.getByText(CHANGED)).toBeVisible();
    await expect(other.getByText('Cây cũ')).toHaveCount(0);
    if (place === 'today') {
      await expect(other.getByText('Việc trong file')).toBeVisible();
      await expect(badge(other)).toHaveText((await badge(page).textContent())!);
    } else {
      // Cây của trang đang mở không còn trong dữ liệu mới.
      await expect(h1(other)).not.toHaveText(/Cây cũ|Ghi nhật ký/);
      await expect(noteField(other)).toHaveCount(0);
    }
    const restored = await dumpStore(page);
    expect(restored['plants']).toEqual(backup.data.plants);
    expect(restored['stageHistory']).toEqual(backup.data.stageHistory);
    expect(restored['journal']).toEqual(backup.data.journal);

    await openSettings(page);
    await clearAll(page);
    await expect(other.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
    await expect(other.getByText(CHANGED)).toBeVisible();
    // Chờ mọi việc tab B có thể còn làm dở, rồi kho vẫn phải trống.
    await other.waitForTimeout(500);
    for (const [table, rows] of Object.entries(await dumpStore(page))) {
      expect(rows, table).toEqual([]);
    }
    expect(loads).toBe(0);
    expect(
      await other.evaluate(
        () => (window as unknown as { __sameDocument?: boolean }).__sameDocument,
      ),
    ).toBe(true);
    expect(problems).toEqual([]);
    expect(otherProblems).toEqual([]);
  });
}

test('AC-T8-7b: banner nhắc sao lưu: Để sau, hiện lại sau 7 ngày, Sao lưu ngay', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-28T09:00:00'));
  await page.goto('/today');
  await waitForRepositories(page);
  await expect(page.getByText('Bạn chưa có cây nào đang trồng.')).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  await createPlantViaHook(page);
  await page.reload();
  await expect(banner(page)).toContainText('Bạn chưa sao lưu dữ liệu lần nào.');
  await expectNoHorizontalScroll(page);
  await expectTouchTarget(page.getByRole('link', { name: 'Sao lưu ngay' }), 'Sao lưu ngay');
  await expectTouchTarget(page.getByRole('button', { name: 'Để sau' }), 'Để sau');

  await page.getByRole('button', { name: 'Để sau' }).click();
  await expect(banner(page)).toHaveCount(0);
  await expect(h1(page)).toBeFocused();
  // Chờ danh sách việc hiện xong rồi mới kết luận là không có banner.
  const loaded = page.locator('[data-task-group], [data-nothing-due]').first();
  for (const day of ['2026-12-28', '2027-01-03']) {
    await page.clock.setFixedTime(new Date(`${day}T09:00:00`));
    await page.reload();
    await expect(loaded).toBeVisible();
    await page.waitForTimeout(200);
    await expect(banner(page)).toHaveCount(0);
  }

  // Khôi phục không đổi trạng thái tắt, dù file sao lưu đã cũ hơn 14 ngày.
  await openSettings(page);
  await restore(page, makeBackup().backup);
  await expect(page.getByText('Việc trong file')).toBeVisible();
  await page.waitForTimeout(200);
  await expect(banner(page)).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2027-01-04T09:00:00'));
  await page.reload();
  await expect(banner(page)).toContainText('Lần sao lưu gần nhất đã 30 ngày trước.');
  await page.getByRole('link', { name: 'Sao lưu ngay' }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await backUp(page);
  await page.goto('/today');
  await expect(page.getByText('Việc trong file')).toBeVisible();
  await page.waitForTimeout(200);
  await expect(banner(page)).toHaveCount(0);
});

test('AC-T8-7b: xoá toàn bộ dữ liệu thì xoá cả trạng thái tắt banner', async ({ page }) => {
  await page.goto('/today');
  await waitForRepositories(page);
  await createPlantViaHook(page);
  await page.reload();
  await page.getByRole('button', { name: 'Để sau' }).click();
  await expect(banner(page)).toHaveCount(0);
  await openSettings(page);
  await clearAll(page);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await createPlantViaHook(page);
  await page.reload();
  await expect(banner(page)).toBeVisible();
});

test('hộp thoại khôi phục đang mở ở tab B bị đóng khi tab A thay dữ liệu', async ({
  page,
  context,
}) => {
  await openSettings(page);
  const other = await context.newPage();
  await openSettings(other);
  await fileInput(other).setInputFiles(jsonFile(makeBackup({ name: 'Của tab B' }).backup));
  await expect(restoreButton(other)).toBeVisible();
  await restore(page, makeBackup({ name: 'Của tab A' }).backup);
  await expect(restoreButton(other)).toHaveCount(0);
  await expect(other.getByText(CHANGED)).toBeVisible();
  expect((await dumpStore(page))['plants']!.map((p) => p['name'])).toEqual(['Của tab A']);
});

test('AC-T8-5a: tab A xoá toàn bộ khi tab B còn đang tạo file: settings vẫn rỗng, còn nhắc sao lưu', async ({
  page,
  context,
}) => {
  await page.goto('/today');
  await waitForRepositories(page);
  await seedSampleData(page);
  await openSettings(page);
  const other = await context.newPage();
  await openSettings(other);
  await other.evaluate(() => {
    const read = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = async function () {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return read.call(this);
    };
  });
  const downloading = other.waitForEvent('download');
  await backupButton(other).click();
  await clearAll(page);
  await expect(other.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
  await downloading;
  await other.waitForTimeout(300);
  expect((await dumpStore(page))['settings']).toEqual([]);

  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await createPlantViaHook(page);
  await page.reload();
  await expect(banner(page)).toContainText('Bạn chưa sao lưu dữ liệu lần nào.');
});
