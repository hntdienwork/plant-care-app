import { expect, test } from './fixtures';
import {
  browserToday,
  createPhotoViaHook,
  createPlantViaHook,
  seedSampleData,
  waitForRepositories,
  type E2eWindow,
} from './data-helpers';
import { collectProblems } from './helpers';
import { addDays } from './t5-helpers';
import {
  backUp,
  backupButton,
  clearAll,
  clearButton,
  dumpStore,
  openSettings,
  restore,
  settingsOf,
  type BackupJson,
} from './t8-helpers';
import { seedEntries } from './t7-helpers';

// Sao lưu và vòng sao lưu, xoá, khôi phục (AC-T8-1, AC-T8-2, AC-T8-5a, AC-T8-13).

test('AC-T8-1a: file đúng tên, đủ trường, đúng số bản ghi và byte ảnh; trang hiện giờ sao lưu mới', async ({
  page,
}) => {
  await page.goto('/today');
  await waitForRepositories(page);
  await seedSampleData(page);
  await openSettings(page);
  await expect(page.locator('[data-info="last-backup"]')).toHaveText('Chưa sao lưu lần nào.');
  const { name, text } = await backUp(page);
  expect(name).toBe(`plant-care-backup-${await browserToday(page)}.json`);
  await expect(page.getByText(/^Đã tạo file sao lưu\./)).toBeVisible();

  const json = JSON.parse(text) as BackupJson;
  expect(json).toMatchObject({ app: 'vuon-nha', schemaVersion: 2 });
  expect((await settingsOf(page))['lastBackupAt']).toBe(json.exportedAt);
  await expect(page.locator('[data-info="last-backup"]')).toHaveText(
    /^\d\d\/\d\d\/\d{4} \d\d:\d\d$/,
  );

  const store = await dumpStore(page);
  const { photos, settings, ...tables } = json.data;
  for (const [table, rows] of Object.entries(tables)) {
    expect(rows.length, table).toBeGreaterThan(0);
    const byId = [...rows].sort((a, b) => (String(a['id']) < String(b['id']) ? -1 : 1));
    expect(byId, table).toEqual(store[table]);
  }
  // `updatedAt` trong kho đổi thêm lần nữa khi ghi `lastBackupAt`, sau khi file đã tạo.
  expect({ ...settings, id: 'settings', updatedAt: '' }).toEqual({
    ...store['settings']![0],
    updatedAt: '',
  });
  expect(photos).toHaveLength(store['photos']!.length);
  // Byte gốc của seedSampleData: (i * 31 + seed * 17) % 256, ảnh 6000 byte, seed 1 và 2.
  const expected = [1, 2].map((seed) =>
    Buffer.from(Array.from({ length: 6000 }, (_, i) => (i * 31 + seed * 17) % 256)),
  );
  const actual = photos.map((photo) => Buffer.from(photo.blob.base64, 'base64'));
  for (const bytes of expected) expect(actual.some((b) => b.equals(bytes))).toBe(true);

  // Nút bị vô hiệu lúc chạy, xong thì nhận lại focus.
  await expect(backupButton(page)).toBeFocused();

  // "Tải lại file" cho đúng file đó.
  const again = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Tải lại file' }).click();
  expect((await again).suggestedFilename()).toBe(name);
});

test('AC-T8-2a, AC-T8-13: sao lưu, xoá toàn bộ, khôi phục qua giao diện: 6 bảng giống từng trường', async ({
  page,
  baseURL,
}) => {
  const problems = collectProblems(page);
  const external: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(baseURL!) && !/^(data|blob):/.test(url)) external.push(url);
  });
  await page.goto('/today');
  await waitForRepositories(page);
  const today = await browserToday(page);
  const startDate = addDays(today, -20);
  const cover = await createPhotoViaHook(page);
  const active = await createPlantViaHook(page, {
    name: 'Cây 🌶️ "nháy" \\ é',
    startDate,
    coverPhotoId: cover,
  });
  const harvested = await createPlantViaHook(page, {
    name: 'Đã hái',
    startDate,
    status: 'harvested',
  });
  const dead = await createPlantViaHook(page, { name: 'Đã chết', startDate, status: 'dead' });
  await page.evaluate(
    async ({ active, today }) => {
      const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
      const completedAt = new Date().toISOString();
      const task = {
        plantId: active,
        templateId: null,
        stageKey: null,
        type: 'other',
        origin: 'user',
        dueDate: today,
        completedAt: null,
      };
      await repos.careTasks.createMany([
        { ...task, title: 'Chờ', status: 'pending' },
        { ...task, title: 'Xong', status: 'done', completedAt },
        { ...task, title: 'Bỏ', status: 'skipped', completedAt },
        { ...task, title: 'Huỷ', status: 'cancelled' },
      ]);
    },
    { active, today },
  );
  await seedEntries(page, active, [
    {
      date: today,
      note: 'Dòng một\nDòng hai\tTiếng Việt đủ dấu: ằẵặ 👨‍🌾',
      heightCm: 12.5,
      photoIds: [await createPhotoViaHook(page), await createPhotoViaHook(page)],
    },
    { date: startDate, note: 'Chỉ chữ' },
  ]);
  await seedEntries(page, harvested, [{ date: startDate, note: 'Của cây đã hái' }]);
  await seedEntries(page, dead, [{ date: startDate, photoIds: [await createPhotoViaHook(page)] }]);
  // Mở lại để lịch của hôm nay được đồng bộ xong trước khi sao lưu.
  await page.goto('/today');
  await expect(page.locator('li[data-task-id]')).toHaveCount(1);
  await openSettings(page);

  const before = await dumpStore(page);
  expect(before['plants']).toHaveLength(3);
  expect(before['photos']).toHaveLength(4);
  expect(new Set(before['careTasks']!.map((t) => t['status']))).toEqual(
    new Set(['pending', 'done', 'skipped', 'cancelled']),
  );
  const { text } = await backUp(page);

  await clearButton(page).click();
  await expect(page.locator('[data-clear-counts]')).toContainText('3 cây, 4 mục nhật ký, 4 ảnh');
  await page.keyboard.press('Escape');
  await clearAll(page);
  const empty = await dumpStore(page);
  for (const [table, rows] of Object.entries(empty)) expect(rows, table).toEqual([]);

  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expect(page.getByText('Bạn chưa có cây nào đang trồng.')).toBeVisible();
  await openSettings(page);
  await restore(page, text);
  await expect(page.getByText('Đã khôi phục 3 cây, 4 mục nhật ký, 4 ảnh.')).toBeVisible();

  await page.reload();
  await expect(page.locator('li[data-task-id]')).toHaveCount(1);
  const { settings, ...after } = await dumpStore(page);
  const { settings: settingsBefore, ...tablesBefore } = before;
  expect(after).toEqual(tablesBefore);
  const { exportedAt, data } = JSON.parse(text) as BackupJson;
  expect(settings).toEqual([
    { ...settingsBefore![0]!, updatedAt: data.settings!['updatedAt'], lastBackupAt: exportedAt },
  ]);
  expect(problems).toEqual([]);
  expect(external).toEqual([]);
});

test('AC-T8-5a: xoá toàn bộ: gõ sai hoặc Huỷ thì không đổi gì; gõ đúng thì như lần đầu', async ({
  page,
}) => {
  await page.goto('/today');
  await waitForRepositories(page);
  await seedSampleData(page);
  await openSettings(page);
  const before = await dumpStore(page);
  await clearButton(page).click();
  const confirm = page.getByRole('button', { name: 'Xoá vĩnh viễn' });
  await expect(confirm).toBeDisabled();
  await page.getByLabel('Gõ XOÁ để xác nhận').fill('xoá hết');
  await expect(confirm).toBeDisabled();
  await page.getByRole('button', { name: 'Huỷ' }).click();
  await expect(clearButton(page)).toBeFocused();
  expect(await dumpStore(page)).toEqual(before);

  await clearAll(page);
  await expect(page).toHaveURL(/\/today$/);
  for (const [table, rows] of Object.entries(await dumpStore(page))) {
    expect(rows, table).toEqual([]);
  }
  await page.reload();
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expect(page.getByText('Bạn chưa có cây nào đang trồng.')).toBeVisible();
});
