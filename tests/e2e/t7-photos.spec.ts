import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from './fixtures';
import { createPlantViaHook, seedSampleData, dumpData, waitForRepositories } from './data-helpers';
import { makePng } from './t5-helpers';
import {
  allPhotoIds,
  brokenJpg,
  camera,
  entriesOf,
  inspectPhoto,
  jpg,
  library,
  makeCornerJpeg,
  makeNoisePng,
  noteField,
  openNewEntry,
  png,
  previews,
  saveButton,
  saveEntry,
  TOO_LARGE,
  UNREADABLE,
  withExifOrientation,
} from './t7-helpers';

// Ảnh nhật ký (AC-T7-2, AC-T7-3) và hết dung lượng (AC-T7-7a).

const photoErrors = (page: Page) => page.locator('[data-photo-error]');
const overLimit = (page: Page) => page.locator('[data-photo-over-limit]');

async function newPlantForm(page: Page): Promise<string> {
  await page.goto('/today');
  await waitForRepositories(page);
  const id = await createPlantViaHook(page);
  await openNewEntry(page, id);
  return id;
}

test('AC-T7-2a: một lượt có ảnh tốt và hỏng: 2 dòng lỗi, 2 ảnh, đúng thứ tự', async ({ page }) => {
  const id = await newPlantForm(page);
  await library(page).setInputFiles([
    png('dau.png', await makePng(page, 50, 20)),
    brokenJpg('ghi-chu.jpg'),
    jpg('qua-lon.jpg', Buffer.alloc(10 * 1024 * 1024 + 1)),
    jpg('cuoi.jpg', await makeCornerJpeg(page, 20, 50)),
  ]);
  await expect(photoErrors(page)).toHaveText([
    `ghi-chu.jpg: ${UNREADABLE}`,
    `qua-lon.jpg: ${TOO_LARGE}`,
  ]);
  await expect(previews(page)).toHaveCount(2);
  await saveEntry(page, id);
  const [entry] = await entriesOf(page, id);
  expect(entry!.photoIds).toHaveLength(2);
  const sizes = [];
  for (const photoId of entry!.photoIds) {
    const { width, height } = await inspectPhoto(page, photoId);
    sizes.push([width, height]);
  }
  expect(sizes).toEqual([
    [50, 20],
    [20, 50],
  ]);
});

test('AC-T7-2b: chọn 7 ảnh thì nhận 5 ảnh đầu, nêu tên 2 file còn lại, bỏ 1 thì chọn lại được', async ({
  page,
}) => {
  await newPlantForm(page);
  const image = await makePng(page, 30, 30);
  await library(page).setInputFiles([1, 2, 3, 4, 5, 6, 7].map((n) => png(`anh-${n}.png`, image)));
  await expect(previews(page)).toHaveCount(5);
  await expect(overLimit(page)).toHaveText(
    'Mỗi mục tối đa 5 ảnh. Chưa thêm: anh-6.png, anh-7.png.',
  );
  await expect(page.getByText('Đã đủ 5 ảnh.')).toBeVisible();
  await expect(camera(page)).toBeDisabled();
  await expect(library(page)).toBeDisabled();
  await page.getByRole('button', { name: 'Bỏ ảnh 2' }).click();
  await expect(page.getByRole('button', { name: 'Bỏ ảnh 2' })).toBeFocused();
  await expect(previews(page)).toHaveCount(4);
  await library(page).setInputFiles([brokenJpg('hong.jpg'), png('bu.png', image)]);
  await expect(previews(page)).toHaveCount(5);
  await expect(photoErrors(page)).toHaveText([`hong.jpg: ${UNREADABLE}`]);
  await expect(overLimit(page)).toHaveCount(0);
});

test('AC-T7-2c: chọn ảnh rồi Huỷ, hoặc bỏ ảnh rồi lưu: kho không có ảnh thừa', async ({ page }) => {
  const id = await newPlantForm(page);
  const image = png('a.png', await makePng(page, 30, 30));
  await library(page).setInputFiles(image);
  await expect(previews(page)).toHaveCount(1);
  expect(await allPhotoIds(page)).toEqual([]);
  await page.getByRole('link', { name: 'Huỷ' }).click();
  await expect(page).toHaveURL(new RegExp(`/my-plants/${id}$`));
  expect(await allPhotoIds(page)).toEqual([]);
  expect(await entriesOf(page, id)).toEqual([]);

  await openNewEntry(page, id);
  await library(page).setInputFiles(image);
  await page.getByRole('button', { name: 'Bỏ ảnh 1' }).click();
  await expect(library(page)).toBeFocused();
  await noteField(page).fill('Không ảnh');
  await saveEntry(page, id);
  expect((await entriesOf(page, id))[0]!.photoIds).toEqual([]);
  expect(await allPhotoIds(page)).toEqual([]);
});

test('AC-T7-3a: PNG 3000x2000 thành 1600x1067, thumbnail <= 400; ảnh 300x200 giữ nguyên cỡ', async ({
  page,
}) => {
  const id = await newPlantForm(page);
  await library(page).setInputFiles([
    png('lon.png', await makePng(page, 3000, 2000)),
    png('nho.png', await makePng(page, 300, 200)),
  ]);
  await expect(previews(page)).toHaveCount(2);
  await saveEntry(page, id);
  const [entry] = await entriesOf(page, id);
  const [large, small] = [
    await inspectPhoto(page, entry!.photoIds[0]!),
    await inspectPhoto(page, entry!.photoIds[1]!),
  ];
  expect(large).toMatchObject({
    width: 1600,
    height: 1067,
    blob: { width: 1600, height: 1067, type: 'image/jpeg' },
    thumbnail: { width: 400, height: 267 },
  });
  expect(small).toMatchObject({
    width: 300,
    height: 200,
    blob: { width: 300, height: 200 },
    thumbnail: { width: 300, height: 200 },
  });
});

test('AC-T7-3b: JPEG có EXIF hướng 6 được lưu đúng chiều, không còn EXIF', async ({ page }) => {
  const id = await newPlantForm(page);
  // Điểm ảnh gốc nằm ngang: đỏ, lục / lam, trắng. Hướng 6 = xoay 90 độ theo chiều kim đồng hồ khi hiển thị.
  const raw = await makeCornerJpeg(page, 1200, 800);
  await library(page).setInputFiles([
    jpg('xoay.jpg', withExifOrientation(raw, 6)),
    jpg('thuong.jpg', raw),
  ]);
  await expect(previews(page)).toHaveCount(2);
  await saveEntry(page, id);
  const [entry] = await entriesOf(page, id);
  const rotated = await inspectPhoto(page, entry!.photoIds[0]!);
  const corners = ['B', 'R', 'W', 'G'];
  expect(rotated).toMatchObject({
    width: 800,
    height: 1200,
    blob: { width: 800, height: 1200, corners, hasExif: false },
    thumbnail: { width: 267, height: 400, corners, hasExif: false },
  });
  const plain = await inspectPhoto(page, entry!.photoIds[1]!);
  expect(plain.blob).toMatchObject({ width: 1200, height: 800, corners: ['R', 'G', 'B', 'W'] });
});

/**
 * Dùng hồ sơ trình duyệt lưu trên đĩa như người dùng thật: ở context ẩn danh mặc định của Playwright, Chromium giữ
 * lại byte của lần ghi bị từ chối trong bộ nhớ, nên sau lần lỗi đầu mọi lần ghi nhỏ cũng hết hạn mức.
 * Hạn mức CDP đặt trước khi origin ghi lần đầu, vì Chromium nhớ tạm dung lượng còn lại.
 */
test('AC-T7-7a: hết dung lượng: báo lỗi, form và dữ liệu cũ còn nguyên, bỏ ảnh lớn hoặc bỏ giới hạn thì lưu được', async ({
  playwright,
  baseURL,
  viewport,
  isMobile,
  hasTouch,
}) => {
  // Không đặt trong thư mục kết quả test: đường dẫn dài có dấu làm Chromium không mở được IndexedDB.
  const profile = mkdtempSync(join(tmpdir(), 'vuon-nha-t7-'));
  const context = await playwright.chromium.launchPersistentContext(profile, {
    baseURL: baseURL!,
    viewport,
    isMobile,
    hasTouch,
  });
  try {
    const page = context.pages()[0]!;
    const cdp = await context.newCDPSession(page);
    const origin = new URL(baseURL!).origin;
    await cdp.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: 1_000_000 });
    await page.goto('/today');
    await waitForRepositories(page);
    const ids = await seedSampleData(page);
    const [entryBefore] = await entriesOf(page, ids.plantId);
    const before = await dumpData(page, ids);
    const photosBefore = await allPhotoIds(page);
    const big = png('nhieu.png', await makeNoisePng(page, 1600, 1200));

    for (const path of ['journal/new', `journal/${entryBefore!.id}/edit`]) {
      const saved = path.endsWith('edit') ? 1 : 0;
      await page.goto(`/my-plants/${ids.plantId}/${path}`);
      await noteField(page).fill('Ảnh lớn');
      await library(page).setInputFiles(big);
      await expect(previews(page)).toHaveCount(saved + 1);
      await saveButton(page).click();
      await expect(page.getByRole('alert')).toHaveText(
        'Bộ nhớ trình duyệt đã đầy nên chưa lưu được nhật ký. Hãy bỏ bớt ảnh ở mục này, hoặc xoá ảnh hay cây cũ rồi thử lại. App chưa có chức năng sao lưu, nên hãy giữ ảnh gốc trên máy trước khi xoá.',
      );
      await expect(noteField(page)).toHaveValue('Ảnh lớn');
      await expect(previews(page)).toHaveCount(saved + 1);
      expect(await dumpData(page, ids)).toEqual(before);
      expect(await allPhotoIds(page)).toEqual(photosBefore);
    }

    // Còn hạn mức: bỏ ảnh lớn thì lưu được. Bỏ hạn mức thì lưu được cả ảnh lớn.
    await page.getByRole('button', { name: 'Bỏ ảnh 2' }).click();
    await saveEntry(page, ids.plantId);
    expect(await allPhotoIds(page)).toEqual(photosBefore);
    await openNewEntry(page, ids.plantId);
    await library(page).setInputFiles(big);
    await saveButton(page).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await cdp.send('Storage.overrideQuotaForOrigin', { origin });
    await saveEntry(page, ids.plantId);
    expect(await entriesOf(page, ids.plantId)).toHaveLength(2);
    expect(await allPhotoIds(page)).toHaveLength(photosBefore.length + 1);
  } finally {
    await context.close();
    rmSync(profile, { recursive: true, force: true });
  }
});
