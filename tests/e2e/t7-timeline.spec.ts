import { expect, test, type Page } from './fixtures';
import {
  browserToday,
  createPhotoViaHook,
  createPlantViaHook,
  waitForRepositories,
  type E2eWindow,
} from './data-helpers';
import { addDays, createViaForm, dialog, h1, makePng, readPlant, vnDate } from './t5-helpers';
import {
  allPhotoIds,
  brokenJpg,
  entriesOf,
  entryItems,
  journal,
  library,
  noteField,
  openNewEntry,
  png,
  previews,
  saveEntry,
  seedEntries,
  thumbs,
} from './t7-helpers';

// Dòng thời gian, phóng to, sửa, xoá (AC-T7-4), ghi chú là text (AC-T7-6).

const ENDED = 'Cây đã kết thúc, nhật ký chỉ xem được.';
const STAGES = readPlant('rau-den').stages;

async function newPlant(page: Page): Promise<{ id: string; today: string }> {
  await page.goto('/today');
  await waitForRepositories(page);
  return { id: await createPlantViaHook(page), today: await browserToday(page) };
}

/** Ghi mục có `sizes.length` ảnh qua giao diện. */
async function addEntry(page: Page, plantId: string, note: string, sizes: [number, number][]) {
  await openNewEntry(page, plantId);
  await noteField(page).fill(note);
  const files = [];
  for (const [w, h] of sizes) files.push(png(`${w}x${h}.png`, await makePng(page, w, h)));
  if (files.length > 0) await library(page).setInputFiles(files);
  await expect(previews(page)).toHaveCount(sizes.length);
  await saveEntry(page, plantId);
}

test('AC-T7-4a/4d: thứ tự, tên giai đoạn từ dữ liệu, giai đoạn không rõ', async ({ page }) => {
  const { id, today } = await newPlant(page);
  await seedEntries(page, id, [
    { date: addDays(today, -3), note: 'Cũ nhất', stageKey: null },
    { date: today, note: 'Hôm nay, trước', stageKey: STAGES[1]!.key },
    { date: addDays(today, -1), note: 'Hôm qua', stageKey: 'giai-doan-khong-con' },
    { date: today, note: 'Hôm nay, sau', stageKey: STAGES[2]!.key },
  ]);
  await page.goto(`/my-plants/${id}`);
  await expect(entryItems(page).locator('[data-journal-note]')).toHaveText([
    'Hôm nay, sau',
    'Hôm nay, trước',
    'Hôm qua',
    'Cũ nhất',
  ]);
  await expect(entryItems(page).locator('[data-journal-date]')).toHaveText(
    [0, 0, -1, -3].map((days) => vnDate(addDays(today, days))),
  );
  await expect(entryItems(page).locator('[data-journal-stage]')).toHaveText([
    STAGES[2]!.name,
    STAGES[1]!.name,
    'Không rõ giai đoạn',
    'Không rõ giai đoạn',
  ]);
});

test('AC-T7-4c: chuyển giai đoạn cùng ngày thì mục cũ vẫn giữ giai đoạn lúc ghi', async ({
  page,
}) => {
  const id = await createViaForm(page, 'rau-den');
  await addEntry(page, id, 'Trước khi chuyển', []);
  await page.getByRole('button', { name: 'Chuyển giai đoạn' }).click();
  await dialog(page).getByRole('button', { name: 'Chuyển', exact: true }).click();
  await expect(page.locator('[data-stage-name]')).toHaveText(STAGES[1]!.name);
  await addEntry(page, id, 'Sau khi chuyển', []);
  await expect(entryItems(page).locator('[data-journal-stage]')).toHaveText([
    STAGES[1]!.name,
    STAGES[0]!.name,
  ]);
});

test('AC-T7-4e: phóng to, ảnh trước/sau, Đóng, Esc, trả focus về thumbnail', async ({ page }) => {
  const { id, today } = await newPlant(page);
  await addEntry(page, id, 'Ba ảnh', [
    [1200, 900],
    [600, 1000],
    [50, 50],
  ]);
  const alt = (n: number) => `Ảnh nhật ký ngày ${vnDate(today)}, ${n} trên 3`;
  const image = dialog(page).getByRole('img');
  const naturalSize = () =>
    image.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);

  // Dòng thời gian chỉ dùng thumbnail (NFR-1).
  await expect
    .poll(() =>
      thumbs(page)
        .locator('img')
        .evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).naturalWidth)),
    )
    .toEqual([400, 240, 50]);

  await thumbs(page).first().click();
  await expect(image).toHaveAttribute('alt', alt(1));
  await expect.poll(naturalSize).toEqual([1200, 900]);
  const box = (await image.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.height).toBeLessThanOrEqual(viewport.height);
  expect(box.width / box.height).toBeCloseTo(1200 / 900, 1);
  const [previous, next] = ['Ảnh trước', 'Ảnh sau'].map((name) =>
    dialog(page).getByRole('button', { name }),
  );
  await expect(previous!).toBeDisabled();
  await next!.click();
  await expect(image).toHaveAttribute('alt', alt(2));
  await expect.poll(naturalSize).toEqual([600, 1000]);
  await next!.click();
  await expect(image).toHaveAttribute('alt', alt(3));
  await expect(next!).toBeDisabled();
  await expect(next!).toBeFocused();
  await previous!.click();
  await expect(image).toHaveAttribute('alt', alt(2));
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(thumbs(page).first()).toBeFocused();

  await thumbs(page).nth(1).click();
  await expect(image).toHaveAttribute('alt', alt(2));
  await dialog(page).getByRole('button', { name: 'Đóng' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(thumbs(page).nth(1)).toBeFocused();
});

test('AC-T7-4f: sửa mục 3 ảnh: bỏ 1, thêm 1, đổi ghi chú; Huỷ thì không đổi gì', async ({
  page,
}) => {
  const { id, today } = await newPlant(page);
  await addEntry(page, id, 'Bản đầu', [
    [40, 30],
    [50, 30],
    [60, 30],
  ]);
  const [before] = await entriesOf(page, id);
  const edit = page.getByRole('link', { name: `Sửa nhật ký ngày ${vnDate(today)}` });

  await edit.click();
  await expect(h1(page)).toHaveText('Sửa nhật ký');
  await expect(noteField(page)).toHaveValue('Bản đầu');
  await expect(previews(page)).toHaveCount(3);
  await page.getByRole('button', { name: 'Bỏ ảnh 1' }).click();
  await page.getByRole('link', { name: 'Huỷ' }).click();
  await expect(thumbs(page)).toHaveCount(3);
  expect(await entriesOf(page, id)).toEqual([before]);
  expect(await allPhotoIds(page)).toEqual([...before!.photoIds].sort());

  await edit.click();
  await page.getByRole('button', { name: 'Bỏ ảnh 2' }).click();
  await library(page).setInputFiles(png('moi.png', await makePng(page, 70, 30)));
  await expect(previews(page)).toHaveCount(3);
  await noteField(page).fill('Bản sửa');
  await saveEntry(page, id);
  await page.reload();
  await expect(entryItems(page).locator('[data-journal-note]')).toHaveText('Bản sửa');
  await expect(thumbs(page)).toHaveCount(3);
  await waitForRepositories(page);
  const [after] = await entriesOf(page, id);
  const [first, dropped, third] = before!.photoIds;
  expect(after!.photoIds.slice(0, 2)).toEqual([first, third]);
  expect(after).toMatchObject({ id: before!.id, date: before!.date, stageKey: before!.stageKey });
  const stored = await allPhotoIds(page);
  expect(stored).toEqual([...after!.photoIds].sort());
  expect(stored).not.toContain(dropped);
});

test('AC-T7-4g: xoá mục: Huỷ/Esc không đổi, xác nhận thì mục và ảnh mất, mục khác còn', async ({
  page,
}) => {
  const { id, today } = await newPlant(page);
  await addEntry(page, id, 'Giữ lại', [[40, 30]]);
  await addEntry(page, id, 'Sẽ xoá', [[50, 30]]);
  const [gone, kept] = await entriesOf(page, id);
  await page
    .getByRole('link', { name: /^Sửa nhật ký ngày/ })
    .first()
    .click();
  const trigger = page.getByRole('button', { name: 'Xoá mục này' });
  for (const cancel of ['Escape', 'Huỷ']) {
    await trigger.click();
    await expect(dialog(page)).toContainText(`ngày ${vnDate(today)}`);
    await expect(dialog(page)).toContainText(
      'Ghi chú và ảnh của mục này sẽ bị xoá và không khôi phục được.',
    );
    if (cancel === 'Escape') await page.keyboard.press('Escape');
    else await dialog(page).getByRole('button', { name: cancel }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await entriesOf(page, id)).toEqual([gone, kept]);
  }
  await trigger.click();
  await dialog(page).getByRole('button', { name: 'Xoá mục' }).click();
  await expect(page).toHaveURL(new RegExp(`/my-plants/${id}$`));
  await expect(page.getByRole('status').filter({ hasText: 'Đã xoá mục nhật ký.' })).toBeVisible();
  await expect(entryItems(page).locator('[data-journal-note]')).toHaveText('Giữ lại');
  await expect(page.getByRole('heading', { name: 'Nhật ký', level: 2 })).toBeInViewport();
  expect(await entriesOf(page, id)).toEqual([kept]);
  expect(await allPhotoIds(page)).toEqual(kept!.photoIds);
});

test('AC-T7-4h: cây đã kết thúc: chỉ xem', async ({ page }) => {
  const { id } = await newPlant(page);
  await addEntry(page, id, 'Lần cuối', [[500, 400]]);
  const [entry] = await entriesOf(page, id);
  await page.getByRole('button', { name: 'Kết thúc', exact: true }).click();
  await dialog(page).getByText('Đã thu hoạch').click();
  await dialog(page).getByRole('button', { name: 'Kết thúc cây' }).click();
  await expect(page).toHaveURL(/tab=lich-su/);
  await page.goto(`/my-plants/${id}`);
  await expect(entryItems(page).locator('[data-journal-note]')).toHaveText('Lần cuối');
  await expect(page.getByRole('button', { name: 'Ghi nhật ký' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /^Sửa/ })).toHaveCount(0);
  await thumbs(page).click();
  await expect(dialog(page).getByRole('img')).toBeVisible();
  await expect(dialog(page).getByRole('button', { name: 'Ảnh sau' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  for (const [path, title] of [
    ['journal/new', 'Ghi nhật ký'],
    [`journal/${entry!.id}/edit`, 'Sửa nhật ký'],
  ] as const) {
    await page.goto(`/my-plants/${id}/${path}`);
    await expect(h1(page)).toHaveText(title);
    await expect(page.getByText(ENDED)).toBeVisible();
    await expect(page.locator('form')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Về trang chi tiết cây' })).toHaveAttribute(
      'href',
      `/my-plants/${id}`,
    );
  }
});

test('AC-T7-4i: xoá cây xoá hết mục và ảnh của cây, cây khác còn nguyên', async ({ page }) => {
  const { id } = await newPlant(page);
  const other = await createPlantViaHook(page, { name: 'Cây khác' });
  await addEntry(page, id, 'Một', [
    [40, 30],
    [41, 30],
  ]);
  await addEntry(page, id, 'Hai', [[42, 30]]);
  await addEntry(page, other, 'Của cây khác', [[43, 30]]);
  const kept = await entriesOf(page, other);
  await page.goto(`/my-plants/${id}`);
  await page.getByRole('button', { name: 'Xoá', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
  await expect(page).toHaveURL(/\/my-plants$/);
  expect(await entriesOf(page, id)).toEqual([]);
  expect(await entriesOf(page, other)).toEqual(kept);
  expect(await allPhotoIds(page)).toEqual(kept[0]!.photoIds);
});

test('AC-T7-4j: 404 với cây lạ, mục lạ, mục của cây khác', async ({ page }) => {
  const { id, today } = await newPlant(page);
  const other = await createPlantViaHook(page, { name: 'Cây khác' });
  const [entryId] = await seedEntries(page, id, [{ date: today, note: 'x' }]);
  const missing = '3f1c2a4e-8b7d-4c1e-9a2b-0d4e5f6a7b8c';
  for (const path of [
    `${missing}/journal/new`,
    `${id}/journal/${missing}/edit`,
    `${other}/journal/${entryId}/edit`,
    'a/b',
  ]) {
    await page.goto(`/my-plants/${path}`);
    await expect(h1(page), path).toHaveText('Không tìm thấy trang');
  }
});

test('AC-T7-4k: 25 mục: hiện 20, bấm Xem thêm thì đủ 25 và nút biến mất', async ({ page }) => {
  const { id, today } = await newPlant(page);
  await seedEntries(
    page,
    id,
    Array.from({ length: 25 }, (_, i) => ({ date: addDays(today, -i), note: `Mục ${i + 1}` })),
  );
  await page.goto(`/my-plants/${id}`);
  await expect(entryItems(page)).toHaveCount(20);
  await expect(entryItems(page).last()).toContainText('Mục 20');
  const more = page.getByRole('button', { name: 'Xem thêm nhật ký' });
  await more.click();
  await expect(entryItems(page)).toHaveCount(25);
  await expect(more).toHaveCount(0);
  await expect(entryItems(page).nth(20)).toBeFocused();
});

test('AC-T7-4l: ảnh có byte hỏng hiện chữ thay thế, không crash', async ({ page }) => {
  const { id, today } = await newPlant(page);
  const good = await createPhotoViaHook(page);
  const bad = await page.evaluate(async () => {
    const blob = new Blob(['khong phai anh'], { type: 'image/jpeg' });
    const photo = await (window as E2eWindow).__PLANT_CARE_E2E__!.photos.create({
      blob,
      thumbnail: blob,
      mimeType: 'image/jpeg',
      width: 10,
      height: 10,
    });
    return photo.id;
  });
  await seedEntries(page, id, [{ date: today, photoIds: [good, bad] }]);
  await page.goto(`/my-plants/${id}`);
  await expect(journal(page).getByText('Không hiển thị được ảnh này.')).toHaveCount(1);
  await thumbs(page).first().click();
  await dialog(page).getByRole('button', { name: 'Ảnh sau' }).click();
  await expect(dialog(page).getByText('Không hiển thị được ảnh này.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(h1(page)).toHaveText('Cây thử');
});

test('AC-T7-6: HTML trong ghi chú và tên file hiện nguyên văn', async ({ page }) => {
  const alerts: string[] = [];
  page.on('dialog', (d) => {
    alerts.push(d.message());
    void d.dismiss();
  });
  const html = '<img src=x onerror=alert(1)><script>alert(2)</script>';
  const { id } = await newPlant(page);
  await openNewEntry(page, id);
  await noteField(page).fill(`${html} https://example.com`);
  await library(page).setInputFiles(brokenJpg('<img src=x onerror=alert(3)>.jpg'));
  await expect(page.locator('[data-photo-error]')).toContainText(
    '<img src=x onerror=alert(3)>.jpg',
  );
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  await saveEntry(page, id);
  await expect(entryItems(page).locator('[data-journal-note]')).toHaveText(
    `${html} https://example.com`,
  );
  await expect(entryItems(page).locator('[data-journal-note] a')).toHaveCount(0);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  await page.getByRole('link', { name: /^Sửa nhật ký ngày/ }).click();
  await expect(noteField(page)).toHaveValue(`${html} https://example.com`);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(alerts).toEqual([]);
});
