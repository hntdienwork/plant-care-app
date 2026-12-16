import { expect, test } from '@playwright/test';
import { APP_NAME, collectProblems, mainNav } from './helpers';

// QC T3b vòng 1: thêm dữ liệu 3 cây thật không làm vỡ trang thư viện (T4 chưa làm, vẫn là placeholder).
test.describe('QC T3b: trang thư viện không vỡ sau khi có dữ liệu thật', () => {
  const pages = [
    { path: '/library', heading: 'Thư viện cây' },
    { path: '/library/rau-den', heading: 'Chi tiết cây trong thư viện', slug: 'rau-den' },
    { path: '/library/hung-que', heading: 'Chi tiết cây trong thư viện', slug: 'hung-que' },
    { path: '/library/ot', heading: 'Chi tiết cây trong thư viện', slug: 'ot' },
  ];

  for (const { path, heading, slug } of pages) {
    test(`${path} hiển thị, tải lại vẫn đúng, console sạch`, async ({ page }) => {
      const problems = collectProblems(page);
      for (const action of ['goto', 'reload'] as const) {
        if (action === 'goto') {
          await page.goto(path);
        } else {
          await page.reload();
        }
        await expect(page).toHaveURL(new RegExp(`${path}$`));
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
        await expect(page).toHaveTitle(`${heading} - ${APP_NAME}`);
        await expect(mainNav(page)).toBeVisible();
        if (slug) {
          await expect(page.getByTestId('library-slug')).toHaveText(slug);
        }
      }
      await page.waitForLoadState('networkidle');
      expect(problems).toEqual([]);
    });
  }
});
