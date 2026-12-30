/* eslint-disable @typescript-eslint/no-explicit-any -- spec QC độc lập, dữ liệu đọc thô */
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expect, test } from './helpers';

// QC độc lập T8 (vòng 1), phần service worker: AC-T8-8c, 9a đến 9c. Chỉ dùng lại server tĩnh và các bản build của bộ
// PWA; thao tác và cách đọc kho viết riêng.
const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const note = (page: Page) => page.getByLabel('Ghi chú', { exact: true });
const AVAILABLE = 'Có bản mới của app. Hãy lưu nội dung đang nhập trước khi cập nhật.';
const ELSEWHERE = 'App đã được cập nhật ở tab khác. Hãy lưu nội dung đang nhập rồi tải lại trang.';

async function firstOpen(page: Page) {
  await page.goto('/today');
  await button(page, 'Bắt đầu').click();
  await expect(h1(page)).toHaveText('Hôm nay');
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
}
async function createPlant(page: Page, name: string) {
  await page.goto('/my-plants/new?species=ot');
  await page.getByLabel('Tên cây').fill(name);
  await button(page, 'Lưu').click();
  await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname.split('/').pop()!;
}
async function writeEntry(page: Page, plantId: string, text: string) {
  await page.goto(`/my-plants/${plantId}/journal/new`);
  await note(page).fill(text);
  await page.getByLabel('Chọn ảnh', { exact: true }).setInputFiles('public/icons/icon-192.png');
  await expect(button(page, /^Bỏ ảnh 1$/)).toBeVisible();
  await button(page, 'Lưu').click();
  await expect(page).toHaveURL(new RegExp(`/my-plants/${plantId}$`));
}
/** Cả kho, đọc bằng IndexedDB thuần. Blob thành cỡ và SHA-256. */
function store(page: Page): Promise<Record<string, any[]>> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('vuon-nha');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => resolve(open.result);
    });
    const result: Record<string, any[]> = {};
    for (const table of ['plants', 'stageHistory', 'careTasks', 'journal', 'photos', 'settings']) {
      const rows = await new Promise<any[]>((resolve, reject) => {
        const get = db.transaction(table).objectStore(table).getAll();
        get.onerror = () => reject(get.error);
        get.onsuccess = () => resolve(get.result);
      });
      for (const row of rows) {
        for (const [key, value] of Object.entries(row)) {
          if (!(value instanceof Blob)) continue;
          const hash = await crypto.subtle.digest('SHA-256', await value.arrayBuffer());
          row[key] = `${value.type} ${value.size} ${[...new Uint8Array(hash)].join('.')}`;
        }
      }
      result[table] = rows;
    }
    db.close();
    return result;
  });
}
const build = (page: Page) =>
  page.evaluate(() => document.documentElement.dataset['build'] ?? 'release');
const lookForUpdate = (page: Page) =>
  page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration())!.update();
  });
function countLoads(page: Page) {
  const seen = { loads: 0 };
  page.on('load', () => (seen.loads += 1));
  return seen;
}

test('mất mạng: mở lại từ tab mới, ghi nhật ký có ảnh, sao lưu, xoá, khôi phục', async ({
  page,
  context,
  server,
}) => {
  await firstOpen(page);
  await server.stop();
  await page.close();

  const app = await context.newPage();
  const errors: string[] = [];
  app.on('pageerror', (e) => errors.push(e.message));
  await app.goto('/library/rau-den');
  await expect(h1(app)).toHaveText('Rau dền');
  await app.goto('/duong-dan-la');
  await expect(h1(app)).toHaveText('Không tìm thấy trang');
  const plantId = await createPlant(app, 'Trồng lúc mất mạng');
  await writeEntry(app, plantId, 'Ghi lúc mất mạng');
  await app.goto('/today');
  await expect(app.locator('main').getByRole('listitem').first()).toBeVisible();
  await app.goto('/settings');
  await expect(h1(app)).toHaveText('Cài đặt');
  const before = await store(app);
  expect(before['photos']).toHaveLength(1);

  const waiting = app.waitForEvent('download');
  await button(app, 'Sao lưu dữ liệu').click();
  const file = readFileSync(await (await waiting).path());
  await button(app, 'Xoá toàn bộ dữ liệu').click();
  await app.getByLabel('Gõ XOÁ để xác nhận').fill('XOÁ');
  await button(app, 'Xoá vĩnh viễn').click();
  await button(app, 'Bắt đầu').click();
  await expect(app.getByText('Bạn chưa có cây nào đang trồng.')).toBeVisible();
  await app.goto('/settings');
  await app
    .getByLabel('Chọn file sao lưu')
    .setInputFiles({ name: 'sao-luu.json', mimeType: 'application/json', buffer: file });
  await button(app, 'Thay thế toàn bộ dữ liệu').click();
  await expect(app.getByText('Đã khôi phục 1 cây, 1 mục nhật ký, 1 ảnh.')).toBeVisible();
  await app.reload();
  await expect(app.locator('main').getByRole('listitem').first()).toBeVisible();
  const after = await store(app);
  // Settings đổi theo FR-15 nên so riêng.
  for (const table of ['plants', 'stageHistory', 'careTasks', 'journal', 'photos']) {
    expect(after[table], table).toEqual(before[table]);
  }
  expect(after['settings']![0].lastBackupAt).toBe(JSON.parse(file.toString()).exportedAt);
  expect(errors).toEqual([]);
});

test('bản mới ra khi hai tab đang gõ: chữ còn nguyên, chỉ tab bấm "Cập nhật" tải lại, dữ liệu không đổi', async ({
  page,
  context,
  server,
}) => {
  await firstOpen(page);
  const plantId = await createPlant(page, 'Cây hai tab');
  await writeEntry(page, plantId, 'Mục có ảnh');
  await page.goto('/today');
  await expect(page.locator('main').getByRole('listitem').first()).toBeVisible();
  const other = await context.newPage();
  const drafts = [
    [page, 'Chữ gõ dở ở tab A'],
    [other, 'Chữ gõ dở ở tab B'],
  ] as const;
  for (const [tab, text] of drafts) {
    await tab.goto(`/my-plants/${plantId}/journal/new`);
    await note(tab).fill(text);
  }
  const before = await store(page);
  const [a, b] = [countLoads(page), countLoads(other)];

  server.deploy('next');
  await lookForUpdate(page);
  for (const [tab, text] of drafts) {
    await expect(tab.getByText(AVAILABLE)).toBeVisible();
    await expect(note(tab)).toHaveValue(text);
  }
  await page.waitForTimeout(1000);
  expect([a.loads, b.loads]).toEqual([0, 0]);

  await button(page, 'Cập nhật').click();
  await expect.poll(() => a.loads).toBe(1);
  await expect(other.getByText(ELSEWHERE)).toBeVisible();
  await page.waitForTimeout(1000);
  expect([a.loads, b.loads]).toEqual([1, 0]);
  expect([await build(page), await build(other)]).toEqual(['next', 'release']);
  expect(await store(page)).toEqual(before);
  await expect(note(other)).toHaveValue(drafts[1][1]);

  await button(other, 'Lưu').click();
  await expect(other).toHaveURL(new RegExp(`/my-plants/${plantId}$`));
  await expect(other.getByText(drafts[1][1])).toBeVisible();
  await button(other, 'Tải lại').click();
  await expect.poll(() => b.loads).toBe(1);
  await expect(other.getByText(drafts[1][1])).toBeVisible();
  expect(await build(other)).toBe('next');
  expect((await store(other))['journal']).toHaveLength(2);
});
