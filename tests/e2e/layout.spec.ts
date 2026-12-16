import { expect, test } from '@playwright/test';
import { mainNav, NAV_LABELS, NAV_PATHS, ROUTES } from './helpers';

// AC-T1-3: bottom nav và bố cục ở 360px, 1024px, 1440px (mỗi viewport là một project Playwright).

test.describe('Bottom nav và bố cục (AC-T1-3)', () => {
  for (const { path } of ROUTES) {
    test(`${path}: đủ 4 mục đúng thứ tự, nhãn không bị cắt, không cuộn ngang`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const links = mainNav(page).getByRole('link');
      await expect(links).toHaveCount(4);
      await expect(links).toHaveText([...NAV_LABELS]);

      for (let i = 0; i < NAV_LABELS.length; i++) {
        const link = links.nth(i);
        await expect(link).toBeVisible();

        // Vùng bấm >= 44x44px.
        const box = await link.boundingBox();
        expect(box, `bounding box của "${NAV_LABELS[i]}"`).not.toBeNull();
        expect(box!.width).toBeGreaterThanOrEqual(44);
        expect(box!.height).toBeGreaterThanOrEqual(44);

        // Nhãn không bị cắt: không có "...", không tràn hộp chứa, và nằm trong viewport.
        const label = link.locator('[data-nav-label]');
        const labelState = await label.evaluate((el) => {
          const style = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return {
            text: el.textContent ?? '',
            overflowing: el.scrollWidth > el.clientWidth + 0.5,
            ellipsis: style.textOverflow === 'ellipsis',
            insideViewport: rect.left >= 0 && rect.right <= window.innerWidth,
          };
        });
        expect(labelState.text).toBe(NAV_LABELS[i]);
        expect(labelState.text).not.toContain('...');
        expect(labelState.text).not.toContain('…');
        expect(labelState.overflowing).toBe(false);
        expect(labelState.ellipsis).toBe(false);
        expect(labelState.insideViewport).toBe(true);
      }

      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }

  test('bấm từng mục thì chuyển đúng route và mục đó có aria-current="page"', async ({ page }) => {
    await page.goto('/today');
    const nav = mainNav(page);

    for (let i = 0; i < NAV_LABELS.length; i++) {
      const link = nav.getByRole('link', { name: NAV_LABELS[i] });
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${NAV_PATHS[i]}$`));
      await expect(link).toHaveAttribute('aria-current', 'page');
      // Chỉ đúng một mục active.
      await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    }
  });

  test('trang con làm mục cha active', async ({ page }) => {
    await page.goto('/library/rau-den');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rau dền');
    await expect(mainNav(page).getByRole('link', { name: 'Thư viện' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await page.goto('/my-plants/abc');
    await expect(mainNav(page).getByRole('link', { name: 'Cây của tôi' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('nội dung cuối trang cuộn tới được và không bị bottom nav che', async ({ page }) => {
    await page.goto('/today');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Thêm tạm nội dung dài vào cuối <main> để mô phỏng trang có nhiều nội dung.
    await page.evaluate(() => {
      const main = document.querySelector('main')!;
      const filler = document.createElement('div');
      filler.style.height = '3000px';
      const marker = document.createElement('p');
      marker.id = 'e2e-end-marker';
      marker.textContent = 'Cuối trang';
      main.append(filler, marker);
      window.scrollTo(0, document.documentElement.scrollHeight);
    });

    const result = await page.evaluate(() => {
      const marker = document.getElementById('e2e-end-marker')!;
      const nav = document.querySelector('nav[aria-label="Điều hướng chính"]')!;
      const m = marker.getBoundingClientRect();
      const n = nav.getBoundingClientRect();
      const hit = document.elementFromPoint(m.left + 1, m.top + m.height / 2);
      return {
        markerBottom: m.bottom,
        navTop: n.top,
        viewportHeight: window.innerHeight,
        markerOnTop: hit === marker || marker.contains(hit),
      };
    });

    expect(result.markerBottom).toBeLessThanOrEqual(result.navTop);
    expect(result.markerBottom).toBeLessThanOrEqual(result.viewportHeight);
    expect(result.markerOnTop).toBe(true);
  });
});
