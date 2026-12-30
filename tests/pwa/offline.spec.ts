import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { collectProblems } from '../e2e/helpers';
import { createViaForm, h1, makePng } from '../e2e/t5-helpers';
import { entryItems, library, noteField, openNewEntry, png, saveEntry } from '../e2e/t7-helpers';
import { backUp, clearAll, dumpStore, openSettings, restore } from '../e2e/t8-helpers';
import {
  cacheNames,
  countLoads,
  DIST,
  expect,
  openApp,
  passWelcome,
  serviceWorkerReady,
  test,
  updateBanner,
} from './helpers';

test('AC-T8-9d, 8e, 13: lần mở đầu tiên: lưu đủ file, không thông báo, không tải lại, console sạch', async ({
  page,
  server,
}) => {
  const problems = collectProblems(page);
  const outside: string[] = [];
  page.context().on('request', (request) => {
    if (!/^(blob|data):/.test(request.url()) && !request.url().startsWith(`${server.url}/`)) {
      outside.push(request.url());
    }
  });
  const loads = countLoads(page);
  await openApp(page);
  await page.waitForTimeout(500);
  expect(loads()).toBe(1);
  await expect(updateBanner(page)).toHaveText('');

  const [name, ...others] = await cacheNames(page);
  expect(name).toMatch(/^vuon-nha-files-[0-9a-f]{16}$/);
  expect(others).toEqual([]);
  const saved = await page.evaluate(
    async (name) =>
      (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname),
    name!,
  );
  for (const file of readdirSync(join(DIST, 'assets'))) expect(saved).toContain(`/assets/${file}`);
  expect(saved).toEqual(
    expect.arrayContaining(['/index.html', '/manifest.webmanifest', '/icons/icon-192.png']),
  );

  // Luồng sao lưu, xoá, khôi phục trên bản phát hành.
  await createViaForm(page, 'rau-den', { name: 'Cây A' });
  await openSettings(page);
  const { text } = await backUp(page);
  await clearAll(page);
  await passWelcome(page);
  await openSettings(page);
  await restore(page, text);
  expect(problems).toEqual([]);
  expect(outside).toEqual([]);
});

test('AC-T8-8c: mất mạng vẫn mở, tải lại, vào URL sâu, ghi, sao lưu và khôi phục được', async ({
  page,
  server,
}) => {
  await openApp(page);
  const plantId = await createViaForm(page, 'rau-den', { name: 'Trồng khi có mạng' });
  const photo = await makePng(page, 300, 200);
  await server.stop();

  await page.goto('/today');
  await page.reload();
  await expect(h1(page)).toHaveText('Hôm nay');
  await page.goto('/library/rau-den');
  await expect(h1(page)).toHaveText('Rau dền');
  await page.goto(`/my-plants/${plantId}`);
  await expect(h1(page)).toHaveText('Trồng khi có mạng');
  await page.goto('/khong-ton-tai');
  await expect(h1(page)).toHaveText('Không tìm thấy trang');

  const offlineId = await createViaForm(page, 'hung-que', { name: 'Trồng khi mất mạng' });
  await openNewEntry(page, offlineId);
  await noteField(page).fill('Ghi khi mất mạng');
  await library(page).setInputFiles(png('anh.png', photo));
  await saveEntry(page, offlineId);
  await page.reload();
  await expect(entryItems(page)).toHaveCount(1);
  await expect(entryItems(page)).toContainText('Ghi khi mất mạng');

  await openSettings(page);
  const { text } = await backUp(page);
  const before = await dumpStore(page);
  expect(before['photos']).toHaveLength(1);
  await clearAll(page);
  await passWelcome(page);
  await openSettings(page);
  await restore(page, text);
  const after = await dumpStore(page);
  for (const table of ['plants', 'stageHistory', 'journal', 'photos']) {
    expect(after[table], table).toEqual(before[table]);
  }
});

test.describe('AC-T8-8f: cài tất cả hoặc không', () => {
  // Chỉ trả sai cho request của SW (sec-fetch-dest: empty), để biết app vẫn chạy nhờ mạng.
  const failures = {
    '404': () => ({ status: 404, body: 'NOT_FOUND' }),
    'HTML thay cho JS': () => ({ type: 'text/html', body: '<!doctype html><div id="root"></div>' }),
  };
  for (const [label, reply] of Object.entries(failures)) {
    test(`một file ${label}: SW không cài, app vẫn chạy, lần sau cài lại được`, async ({
      page,
      server,
    }) => {
      const problems = collectProblems(page);
      let failed = 0;
      server.override = (path, request) => {
        if (!path.startsWith('/assets/index-') || !path.endsWith('.js')) return null;
        if (request.headers['sec-fetch-dest'] !== 'empty') return null;
        failed += 1;
        return reply();
      };
      await page.goto('/today');
      await passWelcome(page);
      await expect.poll(() => failed).toBeGreaterThan(0);
      await expect
        .poll(() =>
          page.evaluate(async () => {
            const registration = await navigator.serviceWorker.getRegistration();
            return registration?.installing ?? registration?.active ?? null;
          }),
        )
        .toBeNull();
      expect(await cacheNames(page)).toEqual([]);
      await createViaForm(page, 'rau-den', { name: 'Vẫn dùng được' });
      await expect(h1(page)).toHaveText('Vẫn dùng được');
      expect(problems).toEqual([]);

      server.override = () => null;
      await page.reload();
      await serviceWorkerReady(page);
    });
  }
});

test('FR-34: thiếu file thì 404 thật, URL sâu về app', async ({ request }) => {
  for (const path of ['/assets/khong-co.js', '/icons/khong-co.png']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  const deep = await request.get('/library/rau-den');
  expect(deep.headers()['content-type']).toContain('text/html');
  for (const response of [deep, await request.get('/sw.js')]) {
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toBe('public, max-age=0, must-revalidate');
  }
});
