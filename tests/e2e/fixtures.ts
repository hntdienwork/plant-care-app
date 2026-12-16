import { test as base, type BrowserContext } from '@playwright/test';
import type { E2eWindow } from './data-helpers';

/**
 * T5 (FR-40, RR1): từ T5, context trình duyệt mới luôn thấy màn chào mừng (F12). Các spec không kiểm F12
 * import `test`/`expect` từ file này: trước mỗi test, một trang phụ trong CÙNG context mở app, ghi
 * `welcomeSeenAt` qua hook e2e rồi đóng lại, nên trang của test mở thẳng vào nội dung.
 * Spec kiểm F12 import từ '@playwright/test' (không dùng fixture này).
 */
export async function markWelcomeSeen(context: BrowserContext, baseURL: string): Promise<void> {
  const page = await context.newPage();
  try {
    await page.goto(new URL('/today', baseURL).toString());
    await page.waitForFunction(() => (window as E2eWindow).__PLANT_CARE_E2E__ !== undefined);
    await page.evaluate(() =>
      (window as E2eWindow).__PLANT_CARE_E2E__!.settings.update({
        welcomeSeenAt: '2026-12-01T00:00:00.000Z',
      }),
    );
  } finally {
    await page.close();
  }
}

export const test = base.extend<{ skipWelcome: boolean }>({
  skipWelcome: [true, { option: true }],
  page: async ({ page, context, baseURL, skipWelcome }, use) => {
    if (skipWelcome) await markWelcomeSeen(context, baseURL!);
    await use(page);
  },
});

export { expect } from '@playwright/test';
export type { Locator, Page } from '@playwright/test';
