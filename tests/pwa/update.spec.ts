import type { Page } from '@playwright/test';
import { collectProblems, mainNav } from '../e2e/helpers';
import {
  createViaForm,
  expectNoHorizontalScroll,
  expectTouchTarget,
  h1,
  makePng,
} from '../e2e/t5-helpers';
import { entryItems, library, noteField, openNewEntry, png, saveEntry } from '../e2e/t7-helpers';
import { dumpStore } from '../e2e/t8-helpers';
import {
  AVAILABLE,
  cacheNames,
  checkForUpdate,
  countLoads,
  ELSEWHERE,
  expect,
  openApp,
  readTool,
  runningBuild,
  serviceWorkerReady,
  test,
  updateBanner,
  updateButton,
} from './helpers';

const DRAFT = 'Đang gõ dở, chưa lưu';

/** App đang chạy bản phát hành, có một cây. Trả id cây. */
async function openWithPlant(page: Page) {
  await openApp(page);
  return createViaForm(page, 'rau-den', { name: 'Cây A' });
}

test('AC-T8-9a: đang gõ nhật ký thì có bản mới: chỉ thông báo, chữ còn nguyên; "Để sau" ẩn', async ({
  page,
  server,
}) => {
  const plantId = await openWithPlant(page);
  await openNewEntry(page, plantId);
  await noteField(page).fill(DRAFT);
  const loads = countLoads(page);
  const problems = collectProblems(page);

  server.deploy('next');
  await checkForUpdate(page);
  await expect(updateBanner(page)).toContainText(AVAILABLE);
  await expect(noteField(page)).toBeFocused();
  await page.waitForTimeout(500);
  await expect(noteField(page)).toHaveValue(DRAFT);

  await page.getByRole('button', { name: 'Để sau' }).click();
  await expect(updateBanner(page)).toHaveText('');
  await expect(noteField(page)).toHaveValue(DRAFT);
  await saveEntry(page, plantId);
  await expect(updateBanner(page)).toHaveText('');
  expect(loads()).toBe(0);
  expect(await runningBuild(page)).toBe('release');
  expect(problems).toEqual([]);
});

test('FR-31.5: "Để sau", đóng hết tab rồi mở lại thì có bản mới, không còn thông báo', async ({
  page,
  context,
  server,
}) => {
  await openApp(page);
  server.deploy('next');
  await checkForUpdate(page);
  await page.getByRole('button', { name: 'Để sau' }).click();
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto('/today');
  await expect(h1(reopened)).toHaveText('Hôm nay');
  expect(await runningBuild(reopened)).toBe('next');
  await expect(updateBanner(reopened)).toHaveText('');
});

test('AC-T8-9b, 9f: "Cập nhật": tải lại đúng một lần, chạy bản mới, dữ liệu và kho khác còn nguyên', async ({
  page,
  server,
}) => {
  // Trường hợp xấu nhất ở phía server: file bị cache HTTP rất lâu, /index.html chuyển hướng về /.
  server.extraHeaders = { 'Cache-Control': 'max-age=3600' };
  server.override = (path) =>
    path === '/index.html' ? { status: 307, headers: { Location: '/' } } : null;
  const plantId = await openWithPlant(page);
  await openNewEntry(page, plantId);
  await noteField(page).fill('Có ảnh');
  await library(page).setInputFiles(png('anh.png', await makePng(page, 300, 200)));
  await saveEntry(page, plantId);
  await page.evaluate(async () => {
    await (await caches.open('kho-khac')).put('/x', new Response('x'));
    localStorage.setItem('vuon-nha:thu', '1');
  });
  const before = await dumpStore(page);
  expect(before['photos']).toHaveLength(1);
  const [oldCache] = (await cacheNames(page)).filter((name) => name.startsWith('vuon-nha-files-'));

  server.deploy('next');
  // Mở lại app: thông báo có cả khi bản mới đã cài và chờ sẵn.
  await checkForUpdate(page);
  await expect(updateBanner(page)).toContainText(AVAILABLE);
  await page.reload();
  expect(await runningBuild(page)).toBe('release');
  await expect(updateBanner(page)).toContainText(AVAILABLE);

  const loads = countLoads(page);
  await updateButton(page).click();
  await expect.poll(loads).toBe(1);
  await expect(entryItems(page)).toHaveCount(1);
  await page.waitForTimeout(1000);
  expect(loads()).toBe(1);
  expect(await runningBuild(page)).toBe('next');
  await expect(updateBanner(page)).toHaveText('');

  expect(await dumpStore(page)).toEqual(before);
  expect(await page.evaluate(() => localStorage.getItem('vuon-nha:thu'))).toBe('1');
  const names = await cacheNames(page);
  expect(names).toHaveLength(2);
  expect(names).toContain('kho-khac');
  expect(names).not.toContain(oldCache);
});

test('AC-T8-9c: tab A cập nhật: tab B không tự tải lại, chữ còn, lưu được, chuyển trang được', async ({
  page,
  context,
  server,
}) => {
  const plantId = await openWithPlant(page);
  const other = await context.newPage();
  await openNewEntry(other, plantId);
  await noteField(other).fill(DRAFT);
  const otherLoads = countLoads(other);
  const loads = countLoads(page);
  const problems = collectProblems(other);

  server.deploy('next');
  await checkForUpdate(page);
  await expect(updateBanner(other)).toContainText(AVAILABLE);
  await updateButton(page).click();
  await expect.poll(loads).toBe(1);
  await expect(updateBanner(other)).toContainText(ELSEWHERE);
  await expect(updateBanner(other)).not.toContainText(AVAILABLE);
  await page.waitForTimeout(500);
  await expect(noteField(other)).toHaveValue(DRAFT);

  await saveEntry(other, plantId);
  await expect(entryItems(other)).toContainText(DRAFT);
  for (const label of ['Hôm nay', 'Thư viện', 'Cài đặt', 'Cây của tôi']) {
    await mainNav(other).getByRole('link', { name: label }).click();
    await expect(h1(other)).toBeVisible();
  }
  expect(otherLoads()).toBe(0);
  expect(loads()).toBe(1);
  expect(await runningBuild(other)).toBe('release');
  expect(problems).toEqual([]);

  await other.getByRole('button', { name: 'Tải lại' }).click();
  await expect.poll(otherLoads).toBe(1);
  await expect(h1(other)).toHaveText('Cây của tôi');
  expect(await runningBuild(other)).toBe('next');
  await expect(updateBanner(other)).toHaveText('');
});

test('AC-T8-8f: bản mới thiếu một file: không cài, bản cũ vẫn phục vụ kể cả khi mất mạng', async ({
  page,
  server,
}) => {
  await openApp(page);
  const names = await cacheNames(page);
  server.deploy('next');
  let failed = 0;
  server.override = (path) => {
    if (path !== '/icons/icon-512.png') return null;
    failed += 1;
    return { status: 404 };
  };
  await checkForUpdate(page).catch(() => undefined);
  await expect.poll(() => failed).toBeGreaterThan(0);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const registration = (await navigator.serviceWorker.getRegistration())!;
        return [registration.installing, registration.waiting, registration.active?.state];
      }),
    )
    .toEqual([null, null, 'activated']);
  await expect(updateBanner(page)).toHaveText('');
  expect(await cacheNames(page)).toEqual(names);
  await server.stop();
  await page.reload();
  await expect(h1(page)).toHaveText('Hôm nay');
  expect(await runningBuild(page)).toBe('release');
});

/** Bản mới hơn đã nâng DB lên version 3 (30 theo cách đánh số của Dexie), như khi một tab khác chạy nó. */
const upgradeDatabase = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('vuon-nha', 30);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          open.result.close();
          resolve();
        };
      }),
  );

test('AC-T8-9e: SW cũ, SW mới đang chờ, DB mới hơn: "Thử lại" ra bản mới, không kẹt ở màn lỗi', async ({
  page,
  server,
}) => {
  await openWithPlant(page);
  await upgradeDatabase(page);
  await expect(h1(page)).toHaveText('Ứng dụng vừa được cập nhật');
  await page.reload();
  await expect(h1(page)).toHaveText('Dữ liệu được tạo bởi phiên bản mới hơn');

  server.deploy('next-schema');
  await checkForUpdate(page);
  // Thông báo bản mới có cả ở màn lỗi.
  await expect(updateBanner(page)).toContainText(AVAILABLE);
  const loads = countLoads(page);
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect.poll(loads).toBe(1);
  await expect(h1(page)).toHaveText('Cây A');
  expect(await runningBuild(page)).toBe('next-schema');
  await page.waitForTimeout(500);
  expect(loads()).toBe(1);
});

test('FR-32: màn "Ứng dụng vừa được cập nhật", chưa có SW nào chờ: nút tự kiểm và lấy bản mới', async ({
  page,
  server,
}) => {
  await openWithPlant(page);
  server.deploy('next-schema');
  await upgradeDatabase(page);
  await expect(h1(page)).toHaveText('Ứng dụng vừa được cập nhật');
  const loads = countLoads(page);
  await page.getByRole('button', { name: 'Tải lại trang' }).click();
  await expect.poll(loads).toBe(1);
  await expect(h1(page)).toHaveText('Cây A');
  expect(await runningBuild(page)).toBe('next-schema');
});

test('AC-T8-12: thông báo bản mới ở 3 cỡ màn hình: không cuộn ngang, đủ vùng chạm, không che nav', async ({
  page,
  context,
  server,
}) => {
  await openApp(page);
  const other = await context.newPage();
  await other.goto('/settings');
  await expect(h1(other)).toHaveText('Cài đặt');
  server.deploy('next');
  await checkForUpdate(page);

  async function checkLayout(target: Page, buttons: string[]) {
    for (const [width, height] of [
      [360, 640],
      [1024, 768],
      [1440, 900],
    ] as const) {
      await target.setViewportSize({ width, height });
      for (const name of buttons) {
        await expectTouchTarget(target.getByRole('button', { name, exact: true }), name);
      }
      await expectNoHorizontalScroll(target);
      // Cuối trang: thông báo vẫn thấy, không đè lên bottom nav.
      await target.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(updateBanner(target)).toBeInViewport({ ratio: 1 });
      const banner = (await updateBanner(target).boundingBox())!;
      const nav = (await mainNav(target).boundingBox())!;
      expect(banner.y + banner.height).toBeLessThan(nav.y);
    }
  }
  await expect(updateBanner(other)).toContainText(AVAILABLE);
  await checkLayout(other, ['Cập nhật', 'Để sau, bản mới của app']);
  await updateButton(page).click();
  await expect(updateBanner(other)).toContainText(ELSEWHERE);
  await checkLayout(other, ['Tải lại']);
});

test('kho file mất và server thiếu file JS: trang không tự mở lại liên tục', async ({
  page,
  server,
}) => {
  await openApp(page);
  await page.evaluate(async () => {
    for (const name of await caches.keys()) await caches.delete(name);
  });
  server.deploy('next');
  server.override = (path) => (path.endsWith('.js') ? { status: 404 } : null);
  const start = server.requests.length;
  await page.goto('/today');
  await page.waitForTimeout(2000);
  const requests = server.requests.slice(start);
  expect(requests.some((path) => path.startsWith('/assets/') && path.endsWith('.js'))).toBe(true);
  expect(requests.filter((path) => path === '/today')).toHaveLength(1);
});

test('/today có cả thông báo bản mới và nhắc sao lưu: hai nút "Để sau" khác tên truy cập', async ({
  page,
  server,
}) => {
  await openWithPlant(page);
  await page.goto('/today');
  server.deploy('next');
  await checkForUpdate(page);
  await expect(updateBanner(page)).toContainText(AVAILABLE);
  const later = page.getByRole('button', { name: /^Để sau/ });
  await expect(later).toHaveText(['Để sau', 'Để sau']);
  for (const name of ['Để sau, bản mới của app', 'Để sau, nhắc sao lưu']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(1);
  }
});

test('RR1: phát hành bản tự gỡ: SW và kho file biến mất, app chạy từ mạng, dữ liệu còn nguyên', async ({
  page,
  server,
}) => {
  const plantId = await openWithPlant(page);
  const before = await dumpStore(page);
  server.override = (path) =>
    path === '/sw.js' ? { type: 'application/javascript', body: readTool('sw-remove.js') } : null;
  server.deploy('next');
  await checkForUpdate(page);
  // Tab đang mở được báo như mọi lần cập nhật, không tự tải lại.
  await expect(updateBanner(page)).toContainText(ELSEWHERE);
  const loads = countLoads(page);
  await page.getByRole('button', { name: 'Tải lại' }).click();
  await expect(h1(page)).toHaveText('Cây A');
  await page.waitForTimeout(1000);
  expect(loads()).toBe(1);
  expect(await runningBuild(page)).toBe('next');
  await expect(updateBanner(page)).toHaveText('');
  expect(await cacheNames(page)).toEqual([]);
  expect(await dumpStore(page)).toEqual(before);

  // Bản sửa xong phát hành lại thì cài được như lần đầu.
  server.override = () => null;
  await page.goto(`/my-plants/${plantId}`);
  await serviceWorkerReady(page);
  await expect(h1(page)).toHaveText('Cây A');
});
