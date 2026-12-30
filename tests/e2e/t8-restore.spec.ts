import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from './fixtures';
import { seedSampleData, waitForRepositories } from './data-helpers';
import { dialog, expectNoHorizontalScroll, expectTouchTarget, h1 } from './t5-helpers';
import { badge } from './t6-helpers';
import {
  backUp,
  backupButton,
  clearButton,
  dumpStore,
  fileInput,
  jsonFile,
  makeBackup,
  openSettings,
  randomPhoto,
  restoreButton,
  type BackupJson,
} from './t8-helpers';

// Khôi phục từ file (AC-T8-3, AC-T8-4, AC-T8-12).

const UNCHANGED = ' Dữ liệu hiện có không thay đổi.';

test('AC-T8-3a: tóm tắt đúng, Huỷ và Esc không đổi gì; xác nhận thì thay hết và còn sau tải lại', async ({
  page,
}) => {
  await page.goto('/today');
  await waitForRepositories(page);
  await seedSampleData(page);
  await openSettings(page);
  const before = await dumpStore(page);
  const { backup, plantId } = makeBackup({ photos: [randomPhoto(3000)] });
  // Một ảnh được nhắc tới mà không có trong file.
  backup.data.plants[0]!['coverPhotoId'] = '00000000-0000-4000-8000-000000000000';

  for (const close of ['Huỷ', 'Esc']) {
    await fileInput(page).setInputFiles(jsonFile(backup, 'ban-sao.json'));
    const box = dialog(page);
    await expect(box).toContainText('File: ban-sao.json');
    const exported = await page.evaluate((iso) => {
      const d = new Date(iso);
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }, backup.exportedAt);
    await expect(box).toContainText(`Ngày xuất: ${exported}`);
    for (const [row, inFile, onDevice] of [
      ['plants', '1', '1'],
      ['journal', '1', '1'],
      ['photos', '1', '2'],
    ]) {
      const cells = box.locator(`[data-restore-row="${row}"] td`);
      await expect(cells).toHaveText([inFile!, onDevice!]);
    }
    await expect(box).toContainText('Thiếu 1 ảnh');
    await expect(box).toContainText(
      'Toàn bộ dữ liệu hiện có trên máy này sẽ bị thay bằng dữ liệu trong file. Không hoàn tác được.',
    );
    await expect(box).toContainText('sao lưu dữ liệu hiện có trước khi thay');
    if (close === 'Huỷ') await page.getByRole('button', { name: 'Huỷ' }).click();
    else await page.keyboard.press('Escape');
    await expect(box).toHaveCount(0);
    expect(await dumpStore(page)).toEqual(before);
  }

  await fileInput(page).setInputFiles(jsonFile(backup));
  await restoreButton(page).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByText('Đã khôi phục 1 cây, 1 mục nhật ký, 1 ảnh.')).toBeVisible();
  await expect(page.getByText('Việc trong file')).toBeVisible();
  // Việc quá hạn trong file và việc kiểm tra giai đoạn do lịch sinh (nếu đã tới hạn).
  const due = await page.locator('li[data-task-id]').count();
  await expect(badge(page)).toHaveText(String(due));

  await page.reload();
  await expect(page.getByText('Việc trong file')).toBeVisible();
  await expect(badge(page)).toHaveText(String(due));
  const after = await dumpStore(page);
  expect(after['plants']).toEqual(backup.data.plants);
  expect(after['journal']).toEqual(backup.data.journal);
  expect(after['photos']!.map((p) => p['id'])).toEqual([backup.data.photos[0]!['id']]);
  expect(after['settings']![0]!['lastBackupAt']).toBe(backup.exportedAt);
  await page.goto(`/my-plants/${plantId}`);
  await expect(h1(page)).toHaveText('Cây trong file');
});

test('AC-T8-12: hộp thoại khôi phục: focus đầu vào Huỷ; đóng bằng Esc, Huỷ hay file lỗi thì focus về ô chọn file', async ({
  page,
}) => {
  await openSettings(page);
  const { backup } = makeBackup();
  for (const close of ['Escape', 'Enter']) {
    await fileInput(page).focus();
    await fileInput(page).setInputFiles(jsonFile(backup));
    await expect(dialog(page).getByRole('button', { name: 'Huỷ' })).toBeFocused();
    await page.keyboard.press(close);
    await expect(dialog(page)).toHaveCount(0);
    await expect(fileInput(page)).toBeFocused();
  }
  await fileInput(page).setInputFiles(jsonFile('không phải JSON'));
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(fileInput(page)).toBeFocused();
});

test('AC-T8-4a: 4 loại file hỏng: đúng thông báo, kho không đổi, chọn file khác được ngay', async ({
  page,
}) => {
  await page.goto('/today');
  await waitForRepositories(page);
  await seedSampleData(page);
  await openSettings(page);
  const before = await dumpStore(page);
  const good = makeBackup({ photos: [randomPhoto(5000)] }).backup;
  const text = JSON.stringify(good);
  const wrong = makeBackup().backup;
  wrong.data.journal[0]!['heightCm'] = 'cao';
  const UNREADABLE = 'Không đọc được file. File không phải bản sao lưu hoặc đã bị hỏng, tải thiếu.';
  const cases: [string, string | object, string][] = [
    ['không phải JSON', 'đây là ghi chú', UNREADABLE],
    ['sai schema', wrong, 'Dữ liệu trong file không hợp lệ nên không khôi phục được.'],
    ['cắt cụt ở giữa ảnh', text.slice(0, text.indexOf('"base64"') + 2000), UNREADABLE],
    [
      'phiên bản mới hơn',
      { ...good, schemaVersion: 3 },
      'File được tạo bởi phiên bản mới hơn của app. Hãy cập nhật app rồi thử lại.',
    ],
  ];
  for (const [label, content, message] of cases) {
    await fileInput(page).setInputFiles(jsonFile(content));
    await expect(page.getByRole('alert'), label).toHaveText(message + UNCHANGED);
    await expect(dialog(page)).toHaveCount(0);
    expect(await dumpStore(page), label).toEqual(before);
  }
  await fileInput(page).setInputFiles(jsonFile(good));
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('AC-T8-4f: tên cây, ghi chú, tên file có mã HTML chỉ hiện dạng chữ', async ({ page }) => {
  let alerts = 0;
  page.on('dialog', (d) => {
    alerts += 1;
    void d.dismiss();
  });
  const html = '<img src=x onerror=alert(1)>';
  await page.goto('/today');
  await openSettings(page);
  const { backup, plantId } = makeBackup({ name: html, note: html });
  await fileInput(page).setInputFiles(jsonFile(backup, `${html}.json`));
  await expect(dialog(page)).toContainText(`File: ${html}.json`);
  await restoreButton(page).click();
  await expect(page.getByText('Việc trong file')).toBeVisible();
  await page.goto(`/my-plants/${plantId}`);
  await expect(h1(page)).toHaveText(html);
  await expect(page.locator('[data-journal-entry]')).toContainText(html);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(alerts).toBe(0);
});

/** Hồ sơ trên đĩa và hạn mức đặt trước lần ghi đầu, vì các lý do ghi ở AC-T7-7a. */
test('AC-T8-3c: không đủ bộ nhớ: báo đúng câu, kho không đổi; bỏ hạn mức thì khôi phục được', async ({
  playwright,
  baseURL,
  viewport,
  isMobile,
  hasTouch,
}) => {
  const profile = mkdtempSync(join(tmpdir(), 'vuon-nha-t8-'));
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
    await seedSampleData(page);
    await openSettings(page);
    const before = await dumpStore(page);
    const { backup } = makeBackup({ photos: [1, 2, 3, 4].map(() => randomPhoto(500_000)) });
    await fileInput(page).setInputFiles(jsonFile(backup));
    await restoreButton(page).click();
    await expect(dialog(page).getByRole('alert')).toHaveText(
      `Không đủ bộ nhớ trên trình duyệt để khôi phục file này.${UNCHANGED}`,
    );
    expect(await dumpStore(page)).toEqual(before);
    await cdp.send('Storage.overrideQuotaForOrigin', { origin });
    await restoreButton(page).click();
    await expect(page.getByText('Đã khôi phục 1 cây, 1 mục nhật ký, 4 ảnh.')).toBeVisible();
    expect((await dumpStore(page))['photos']).toHaveLength(4);
  } finally {
    await context.close();
    rmSync(profile, { recursive: true, force: true });
  }
});

test('AC-T8-12: 200 ảnh khoảng 500 kB: khôi phục rồi sao lưu lại, có trạng thái đang xử lý', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-360', 'NFR-1 đo ở 360px');
  test.setTimeout(180_000);
  const folder = mkdtempSync(join(tmpdir(), 'vuon-nha-t8-lon-'));
  try {
    const path = join(folder, 'lon.json');
    const photos = Array.from({ length: 200 }, () => randomPhoto(500_000));
    const { backup } = makeBackup({ photos });
    writeFileSync(path, JSON.stringify(backup));
    await page.goto('/today');
    await openSettings(page);

    let start = Date.now();
    await fileInput(page).setInputFiles(path);
    await expect(page.getByText('Đang kiểm tra file...')).toBeVisible();
    await expect(dialog(page)).toBeVisible({ timeout: 60_000 });
    const parsed = Date.now() - start;
    start = Date.now();
    await restoreButton(page).click();
    await expect(page.getByText('Đã khôi phục 1 cây, 1 mục nhật ký, 200 ảnh.')).toBeVisible({
      timeout: 60_000,
    });
    const restored = Date.now() - start;

    await openSettings(page);
    start = Date.now();
    const downloading = page.waitForEvent('download', { timeout: 60_000 });
    await backupButton(page).click();
    await expect(page.getByRole('button', { name: 'Đang tạo file sao lưu...' })).toBeDisabled();
    await (await downloading).path();
    const backedUp = Date.now() - start;
    console.log(`NFR-1: đọc file ${parsed} ms, ghi kho ${restored} ms, sao lưu ${backedUp} ms`);
    expect((await dumpStore(page))['photos']).toHaveLength(200);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('AC-T8-12: Cài đặt và các hộp thoại: không cuộn ngang, vùng chạm >= 44px', async ({
  page,
}) => {
  await page.goto('/today');
  await waitForRepositories(page);
  await seedSampleData(page);
  await openSettings(page);
  await backUp(page);
  await expectNoHorizontalScroll(page);
  for (const target of [
    backupButton(page),
    page.getByRole('link', { name: 'Tải lại file' }),
    fileInput(page),
    clearButton(page),
  ]) {
    await expectTouchTarget(target, String(target));
  }
  await clearButton(page).click();
  await expectNoHorizontalScroll(page);
  await expect(dialog(page).getByRole('textbox')).toBeFocused();
  for (const target of [
    dialog(page).getByRole('textbox'),
    ...(await dialog(page).getByRole('button').all()),
  ]) {
    await expectTouchTarget(target, String(target));
  }
  await page.keyboard.press('Escape');
  const long = `${'ten-file-rat-dai'.repeat(12)}.json`;
  await fileInput(page).setInputFiles(jsonFile(makeBackup().backup as BackupJson, long));
  await expect(dialog(page)).toContainText(long);
  // Tên file dài chỉ chiếm tối đa 2 dòng, tiêu đề vẫn trong màn hình.
  const lines = await page.locator('[data-restore-file]').evaluate((el) => {
    return el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight);
  });
  expect(Math.round(lines)).toBe(2);
  await expect(dialog(page).getByRole('heading')).toBeInViewport({ ratio: 1 });
  await expectNoHorizontalScroll(page);
  const width = await dialog(page).evaluate((el) => [el.scrollWidth, el.clientWidth]);
  expect(width[0]).toBeLessThanOrEqual(width[1]!);
  for (const target of await dialog(page).getByRole('button').all()) {
    await expectTouchTarget(target, String(target));
  }
});
