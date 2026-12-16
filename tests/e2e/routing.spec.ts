import { expect, test, type Page } from './fixtures';
import { createPlantViaHook, waitForRepositories } from './data-helpers';
import { APP_NAME, collectProblems, mainNav, ROUTES } from './helpers';

test.describe('Deep link và tải lại trang (AC-T1-4a)', () => {
  // T4: /library/<slug> dùng slug thật. Nội dung kiểm bằng một phần tử đặc trưng của trang.
  const deepLinks = [
    {
      path: '/library/rau-den',
      heading: 'Rau dền',
      content: (page: Page) => page.getByRole('heading', { level: 2, name: 'Nguồn tham khảo' }),
      text: 'Nguồn tham khảo',
    },
    // T5 (FR-40): `/my-plants/abc` là 404 của app (ý kiểm deep link + tải lại vẫn giữ).
    {
      path: '/my-plants/abc',
      heading: 'Không tìm thấy trang',
      content: (page: Page) => page.getByRole('link', { name: 'Về trang Hôm nay' }),
      text: 'Về trang Hôm nay',
    },
  ];

  // T5 (FR-40): deep link + tải lại URL sâu của một cây có thật (tạo qua hook), h1 là tên cây.
  test('mở trực tiếp /my-plants/<id> của cây thật và tải lại vẫn đúng, không lỗi tải JS/CSS', async ({
    page,
  }) => {
    const problems = collectProblems(page);
    await page.goto('/my-plants');
    await waitForRepositories(page);
    const id = await createPlantViaHook(page, { name: 'Cây deep link' });
    const path = `/my-plants/${id}`;
    for (const action of ['goto', 'reload'] as const) {
      if (action === 'goto') await page.goto(path);
      else await page.reload();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cây deep link');
      await expect(page.locator('[data-section="progress"] [data-stage-name]')).toBeVisible();
      await expect(mainNav(page)).toBeVisible();
      const position = await mainNav(page).evaluate((el) => getComputedStyle(el).position);
      expect(position).toBe('fixed');
    }
    expect(problems).toEqual([]);
  });

  for (const { path, heading, content, text } of deepLinks) {
    test(`mở trực tiếp ${path} và tải lại vẫn đúng nội dung, không lỗi tải JS/CSS`, async ({
      page,
    }) => {
      const problems = collectProblems(page);

      for (const action of ['goto', 'reload'] as const) {
        if (action === 'goto') {
          await page.goto(path);
        } else {
          await page.reload();
        }
        await expect(page).toHaveURL(new RegExp(`${path}$`));
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
        await expect(content(page)).toHaveText(text);
        await expect(mainNav(page)).toBeVisible();

        // CSS đã được áp dụng (bottom nav là position: fixed theo Tailwind).
        const position = await mainNav(page).evaluate((el) => getComputedStyle(el).position);
        expect(position).toBe('fixed');
      }

      expect(problems).toEqual([]);
    });
  }
});

test.describe('Trang 404 và chuyển hướng (AC-T1-5)', () => {
  for (const path of ['/khong-ton-tai', '/abc/xyz', '/today/abc', '/library/rau-muong']) {
    test(`${path} hiện trang 404 tiếng Việt của app`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Không tìm thấy trang');
      await expect(page).toHaveTitle(`Không tìm thấy trang - ${APP_NAME}`);
      await expect(mainNav(page)).toBeVisible();
      await expect(mainNav(page).getByRole('link')).toHaveCount(4);

      await page.getByRole('link', { name: 'Về trang Hôm nay' }).click();
      await expect(page).toHaveURL(/\/today$/);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hôm nay');
    });
  }

  test('mở "/" thì chuyển tới /today', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hôm nay');
  });
});

test.describe('Tiếng Việt và console sạch (AC-T1-1, phi chức năng)', () => {
  for (const { path, heading } of ROUTES) {
    test(`${path}: lang="vi", tiêu đề tiếng Việt, không có lỗi/cảnh báo console`, async ({
      page,
    }) => {
      const problems = collectProblems(page);
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
      await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
      await expect(page).toHaveTitle(`${heading} - ${APP_NAME}`);
      // Chờ mạng rảnh để bắt cả lỗi tải tài nguyên muộn (vd favicon).
      await page.waitForLoadState('networkidle');
      expect(problems).toEqual([]);
    });
  }

  test('không gọi dịch vụ ngoài khi chạy', async ({ page, baseURL }) => {
    const external: string[] = [];
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.origin !== new URL(baseURL!).origin && url.protocol !== 'data:') {
        external.push(req.url());
      }
    });
    for (const { path } of ROUTES) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
    }
    expect(external).toEqual([]);
  });
});
