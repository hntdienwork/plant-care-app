import { expect, test, type Page } from './fixtures';
import { mainNav } from './helpers';
import { persistCounterScript, waitForRepositories, type E2eWindow } from './data-helpers';

// AC-T2-6: app xin persistent storage một lần mỗi lần tải app (nếu chưa được cấp).

async function counters(page: Page) {
  return page.evaluate(() => {
    const w = window as E2eWindow;
    return { persist: w.__persistCalls, persisted: w.__persistedCalls };
  });
}

/** Chuyển qua các trang bằng bottom nav (không tải lại trang) để chắc không xin lại. */
async function browseAround(page: Page) {
  for (const label of ['Cây của tôi', 'Thư viện', 'Cài đặt', 'Hôm nay']) {
    await mainNav(page).getByRole('link', { name: label }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
}

test.describe('Persistent storage (AC-T2-6)', () => {
  test('persisted() trả false: gọi persist() đúng 1 lần', async ({ page }) => {
    await page.addInitScript(persistCounterScript, false);
    await page.goto('/today');
    await waitForRepositories(page);
    await page.waitForFunction(() => (window as E2eWindow).__persistCalls === 1);
    await browseAround(page);
    // T8: trang Cài đặt đọc thêm trạng thái persisted(), không xin lại.
    const { persist, persisted } = await counters(page);
    expect(persist).toBe(1);
    expect(persisted).toBeGreaterThanOrEqual(1);
  });

  test('persisted() trả true: không gọi persist()', async ({ page }) => {
    await page.addInitScript(persistCounterScript, true);
    await page.goto('/today');
    await waitForRepositories(page);
    await page.waitForFunction(() => (window as E2eWindow).__persistedCalls === 1);
    await browseAround(page);
    // T8: trang Cài đặt đọc thêm trạng thái persisted(), không xin lại.
    const { persist, persisted } = await counters(page);
    expect(persist).toBe(0);
    expect(persisted).toBeGreaterThanOrEqual(1);
  });
});
