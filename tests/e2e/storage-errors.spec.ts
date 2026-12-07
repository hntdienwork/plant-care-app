import { expect, test, type Page } from '@playwright/test';
import { persistCounterScript, type E2eWindow } from './data-helpers';

// AC-T2-6: IndexedDB không dùng được thì hiện màn lỗi rõ ràng, không trắng trang.

const UNAVAILABLE_HEADING = 'Không thể lưu dữ liệu trên trình duyệt này';

/** Thu lỗi JS chưa bắt (uncaught) trên trang. */
function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function expectErrorScreen(page: Page, heading: string, errors: string[]) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading, { timeout: 5000 });
  await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  // Không trắng trang, không có bottom nav (màn lỗi thay cho toàn bộ app).
  expect((await page.locator('body').innerText()).trim().length).toBeGreaterThan(50);
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toHaveCount(0);
  // Không cuộn ngang (ở mọi viewport, gồm 360px).
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  // Mở DB thất bại thì không xin persistent storage.
  expect(await page.evaluate(() => (window as E2eWindow).__persistCalls)).toBe(0);
  expect(errors).toEqual([]);
}

test.describe('IndexedDB không dùng được (AC-T2-6)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(persistCounterScript, false);
  });

  test('(a) không có window.indexedDB', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'indexedDB');
    });
    await page.goto('/today');
    expect(await page.evaluate(() => typeof (window as { indexedDB?: unknown }).indexedDB)).toBe(
      'undefined',
    );
    await expectErrorScreen(page, UNAVAILABLE_HEADING, errors);
  });

  test('(b) indexedDB.open throw SecurityError', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => {
        throw new DOMException('Trang này không được phép lưu dữ liệu', 'SecurityError');
      };
    });
    await page.goto('/today');
    await expectErrorScreen(page, UNAVAILABLE_HEADING, errors);

    // Nút "Thử lại" tải lại trang; lỗi vẫn còn nên vẫn thấy màn lỗi.
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: 'Thử lại' }).click(),
    ]);
    await expectErrorScreen(page, UNAVAILABLE_HEADING, errors);
  });

  test('(c) request mở báo lỗi', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.addInitScript(() => {
      IDBFactory.prototype.open = function () {
        const request = {
          error: new DOMException('Không mở được dữ liệu', 'AbortError'),
          result: undefined,
          readyState: 'done',
          onerror: null as ((event: unknown) => void) | null,
          onsuccess: null,
          onblocked: null,
          onupgradeneeded: null,
        };
        setTimeout(() => {
          request.onerror?.({ target: request, preventDefault() {}, stopPropagation() {} });
        }, 0);
        return request as unknown as IDBOpenDBRequest;
      };
    });
    await page.goto('/today');
    await expectErrorScreen(page, UNAVAILABLE_HEADING, errors);
  });

  test('request mở không bao giờ xong: sau openTimeoutMs (10 giây) hiện màn lỗi', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-360', 'Chờ 10 giây, chỉ cần chạy ở 1 viewport');
    test.setTimeout(30_000);
    const errors = collectPageErrors(page);
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => ({}) as IDBOpenDBRequest;
    });
    await page.goto('/today');
    await expect(page.getByRole('status')).toHaveText('Đang tải dữ liệu...');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(UNAVAILABLE_HEADING, {
      timeout: 15_000,
    });
    await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('DB trên máy mới hơn app: hiện "Dữ liệu được tạo bởi phiên bản mới hơn"', async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    // Tạo DB "vuon-nha" ở version gốc 20 (= version 2 của app) trước khi app mở (cùng hàng đợi).
    await page.addInitScript(() => {
      const request = indexedDB.open('vuon-nha', 20);
      request.onsuccess = () => request.result.close();
    });
    await page.goto('/today');
    await expectErrorScreen(page, 'Dữ liệu được tạo bởi phiên bản mới hơn', errors);
    // Không xoá hay sửa DB.
    const version = await page.evaluate(async () => {
      const dbs = await indexedDB.databases();
      return dbs.find((d) => d.name === 'vuon-nha')?.version;
    });
    expect(version).toBe(20);
  });
});
