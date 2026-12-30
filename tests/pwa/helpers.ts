import { test as base, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { h1 } from '../e2e/t5-helpers';
import { StaticServer } from './server';

export { expect };

/** Mỗi test có server riêng, đang phục vụ bản phát hành (`dist/`). */
export const test = base.extend<{ server: StaticServer }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright bắt buộc tham số đầu là object destructuring.
  server: async ({}, use) => {
    const server = new StaticServer();
    await server.start();
    await use(server);
    await server.stop();
  },
  baseURL: async ({ server }, use) => use(server.url),
});

export const DIST = resolve(import.meta.dirname, '../../dist');
export const readTool = (name: string) =>
  readFileSync(join(import.meta.dirname, '../../tools/pwa', name), 'utf8');

export const updateBanner = (page: Page) => page.locator('[data-update-banner]');
export const AVAILABLE = 'Có bản mới của app. Hãy lưu nội dung đang nhập trước khi cập nhật.';
export const ELSEWHERE =
  'App đã được cập nhật ở tab khác. Hãy lưu nội dung đang nhập rồi tải lại trang.';
export const updateButton = (page: Page) => page.getByRole('button', { name: 'Cập nhật' });

/** SW đã cài xong và đang quản lý trang. */
export async function serviceWorkerReady(page: Page) {
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
}

/** Bấm "Bắt đầu" ở màn chào mừng, chờ ghi xong. */
export async function passWelcome(page: Page) {
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expect(h1(page)).toHaveText('Hôm nay');
}

/** Mở app lần đầu, chờ SW, qua màn chào mừng. */
export async function openApp(page: Page) {
  await page.goto('/today');
  await passWelcome(page);
  await serviceWorkerReady(page);
}

/** Bản build mà trang đang chạy. Bản phát hành không có dấu. */
export const runningBuild = (page: Page) =>
  page.evaluate(() => document.documentElement.dataset['build'] ?? 'release');

/** Trình duyệt kiểm bản mới, như khi mở app. Không chờ cài xong. */
export const checkForUpdate = (page: Page) =>
  page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration!.update();
  });

export const cacheNames = (page: Page) => page.evaluate(() => caches.keys());

/** Đếm số lần trang được tải từ lúc gọi. */
export function countLoads(page: Page): () => number {
  let loads = 0;
  page.on('load', () => (loads += 1));
  return () => loads;
}
