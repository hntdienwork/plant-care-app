import { expect, test } from './fixtures';
import { browserToday, createPlantViaHook, waitForRepositories } from './data-helpers';
import { APP_NAME, mainNav } from './helpers';
import { addDays, createViaForm, h1, makePng, stage, vnDate } from './t5-helpers';
import {
  camera,
  dateField,
  entriesOf,
  entryItems,
  heightField,
  journal,
  library,
  noteField,
  openNewEntry,
  png,
  previews,
  saveButton,
  savedNotice,
  saveEntry,
  seedEntries,
  thumbs,
} from './t7-helpers';

// Ghi mục nhật ký (AC-T7-1), hai lối chọn ảnh (AC-T7-5a).

test('AC-T7-1a: từ trang chi tiết ghi mục có ghi chú 2 dòng, chiều cao, 1 ảnh', async ({
  page,
}) => {
  const id = await createViaForm(page, 'rau-den', { name: 'Dền sân thượng' });
  const today = await browserToday(page);
  await expect(page.getByText('đang được xây dựng')).toHaveCount(0);
  await expect(journal(page)).toContainText('Chưa có mục nhật ký nào.');
  await page.getByRole('button', { name: 'Ghi nhật ký', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/my-plants/${id}/journal/new$`));
  await expect(h1(page)).toHaveText('Ghi nhật ký');
  await expect(page).toHaveTitle(`Ghi nhật ký - ${APP_NAME}`);
  await expect(page.getByText('Cây: Dền sân thượng')).toBeVisible();
  await expect(mainNav(page).locator('[aria-current="page"]')).toHaveText('Cây của tôi');
  await expect(dateField(page)).toHaveValue(today);

  await noteField(page).fill('Ra lá thật\nTưới buổi sáng');
  await expect(page.getByText('25/2000')).toBeVisible();
  await heightField(page).fill('12,5');
  await library(page).setInputFiles(png('la.png', await makePng(page, 60, 40)));
  await expect(previews(page)).toHaveCount(1);
  await saveEntry(page, id);
  await expect(page.getByRole('heading', { name: 'Nhật ký', level: 2 })).toBeInViewport();

  const check = async () => {
    const item = entryItems(page);
    await expect(item).toHaveCount(1);
    await expect(item.locator('[data-journal-date]')).toHaveText(vnDate(today));
    await expect(item.locator('[data-journal-stage]')).toHaveText(
      stage('rau-den', 'gieo-uom').name,
    );
    expect(await item.locator('[data-journal-note]').innerText()).toBe(
      'Ra lá thật\nTưới buổi sáng',
    );
    await expect(item.getByText('Cao 12,5 cm')).toBeVisible();
    await expect(thumbs(item)).toHaveCount(1);
  };
  await check();
  await page.reload();
  await check();
  await expect(savedNotice(page)).toHaveCount(0);
  await waitForRepositories(page);
  const [entry] = await entriesOf(page, id);
  expect(entry).toMatchObject({
    date: today,
    note: 'Ra lá thật\nTưới buổi sáng',
    heightCm: 12.5,
    stageKey: 'gieo-uom',
  });
  expect(entry!.photoIds).toHaveLength(1);
});

test('AC-T7-1e: chỉ có chiều cao thì không lưu, chỉ có ghi chú hoặc chỉ có ảnh thì lưu được', async ({
  page,
}) => {
  await page.goto('/today');
  await waitForRepositories(page);
  const id = await createPlantViaHook(page);
  await openNewEntry(page, id);
  await heightField(page).fill('5');
  await noteField(page).fill('   ');
  await saveButton(page).click();
  await expect(page.getByText('Hãy viết ghi chú hoặc thêm ít nhất một ảnh.')).toBeVisible();
  await expect(noteField(page)).toBeFocused();
  expect(await entriesOf(page, id)).toEqual([]);
  await noteField(page).fill('Chỉ ghi chú');
  await saveEntry(page, id);

  await openNewEntry(page, id);
  await library(page).setInputFiles(png('a.png', await makePng(page, 30, 20)));
  await expect(previews(page)).toHaveCount(1);
  await saveEntry(page, id);
  expect((await entriesOf(page, id)).map((e) => [e.note, e.photoIds.length])).toEqual([
    ['', 1],
    ['Chỉ ghi chú', 0],
  ]);
});

for (const { zone, expected } of [
  { zone: 'Asia/Ho_Chi_Minh', expected: '2027-01-01' },
  { zone: 'UTC', expected: '2026-12-31' },
]) {
  test.describe(`AC-T7-1f: 2026-12-31T17:30Z ở ${zone}`, () => {
    test.use({ timezoneId: zone });
    test(`ngày mặc định ${expected}, lưu được`, async ({ page }) => {
      await page.clock.install({ time: new Date('2026-12-31T17:30:00Z') });
      await page.goto('/today');
      await waitForRepositories(page);
      const id = await createPlantViaHook(page);
      await openNewEntry(page, id);
      await expect(dateField(page)).toHaveValue(expected);
      await noteField(page).fill('Giao thừa');
      await saveEntry(page, id);
      expect((await entriesOf(page, id))[0]!.date).toBe(expected);
    });
  });
}

test('AC-T7-1g: form mở qua nửa đêm: ngày đã điền không đổi, chọn được ngày mới', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 30, 23, 59) });
  await page.goto('/today');
  await waitForRepositories(page);
  const id = await createPlantViaHook(page);
  await openNewEntry(page, id);
  await expect(dateField(page)).toHaveAttribute('max', '2026-12-30');
  await page.clock.runFor(120_000);
  await expect(dateField(page)).toHaveValue('2026-12-30');
  await expect(dateField(page)).toHaveAttribute('max', '2026-12-31');
  await dateField(page).fill('2026-12-31');
  await noteField(page).fill('Sau nửa đêm');
  await saveEntry(page, id);
  expect((await entriesOf(page, id))[0]!.date).toBe('2026-12-31');
});

test('AC-T7-1h: bấm Lưu 3 lần nhanh ra 1 mục; Back không về form; tải lại không hiện lại thông báo', async ({
  page,
}) => {
  const id = await createViaForm(page, 'ot');
  await page.getByRole('button', { name: 'Ghi nhật ký', exact: true }).click();
  await noteField(page).fill('Một lần');
  await saveButton(page).evaluate((button: HTMLButtonElement) => {
    for (let i = 0; i < 3; i++) button.click();
  });
  await expect(savedNotice(page)).toBeVisible();
  await expect(entryItems(page)).toHaveCount(1);
  expect(await entriesOf(page, id)).toHaveLength(1);
  await page.goBack();
  await expect(page).not.toHaveURL(/journal/);
  await expect(page.locator('[data-journal-form]')).toHaveCount(0);
  await page.goForward();
  await expect(page).toHaveURL(new RegExp(`/my-plants/${id}$`));
  await page.reload();
  await expect(entryItems(page)).toHaveCount(1);
  await expect(page.getByText('Đã lưu nhật ký.')).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(5000);
});

test('AC-T7-5a: đúng hai lối chọn ảnh ở trang ghi và trang sửa, cộng dồn', async ({ page }) => {
  await page.goto('/today');
  await waitForRepositories(page);
  const id = await createPlantViaHook(page);
  const [entryId] = await seedEntries(page, id, [
    { date: addDays(await browserToday(page), -1), note: 'Có sẵn' },
  ]);
  const image = await makePng(page, 40, 30);
  for (const path of [`journal/new`, `journal/${entryId}/edit`]) {
    await page.goto(`/my-plants/${id}/${path}`);
    await expect(page.locator('input[type="file"]')).toHaveCount(2);
    await expect(camera(page)).toHaveAttribute('accept', 'image/*');
    await expect(camera(page)).toHaveAttribute('capture', 'environment');
    await expect(camera(page)).not.toHaveAttribute('multiple');
    await expect(library(page)).toHaveAttribute('accept', 'image/*');
    await expect(library(page)).toHaveAttribute('multiple', '');
    await expect(library(page)).not.toHaveAttribute('capture');
    await camera(page).setInputFiles(png('chup.png', image));
    await expect(previews(page)).toHaveCount(1);
    await library(page).setInputFiles([png('a.png', image), png('b.png', image)]);
    await expect(previews(page)).toHaveCount(3);
    await camera(page).setInputFiles(png('chup.png', image));
    await expect(previews(page)).toHaveCount(4);
  }
});
