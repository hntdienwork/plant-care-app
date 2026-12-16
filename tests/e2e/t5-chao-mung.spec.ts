import { expect, test, type Page } from '@playwright/test';
import { waitForRepositories, type E2eWindow } from './data-helpers';
import { APP_NAME, collectProblems, mainNav } from './helpers';
import { expectNoHorizontalScroll, expectTouchTarget, h1 } from './t5-helpers';

// AC-T5-1a/1b (F12): spec này CỐ Ý không dùng fixture bỏ qua màn chào mừng (tests/e2e/fixtures.ts).

async function expectWelcome(page: Page) {
  await expect(h1(page)).toContainText(APP_NAME);
  await expect(page.getByText('Dữ liệu chỉ lưu trên thiết bị này')).toBeVisible();
  await expect(page.getByText(/sao lưu/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
  await expect(mainNav(page)).toHaveCount(0);
  await expect(page).toHaveTitle(`Chào mừng - ${APP_NAME}`);
}

test.describe('Màn chào mừng (AC-T5-1)', () => {
  test('AC-T5-1a: context mới mở /today, context mới khác mở /library/ot đều thấy màn chào mừng', async ({
    page,
    browser,
  }) => {
    const problems = collectProblems(page);
    await page.goto('/today');
    await expectWelcome(page);
    await expectNoHorizontalScroll(page);
    await expectTouchTarget(page.getByRole('button', { name: 'Bắt đầu' }), 'Bắt đầu');
    expect(problems).toEqual([]);

    const other = await browser.newContext();
    try {
      const page2 = await other.newPage();
      await page2.goto('/library/ot');
      await expectWelcome(page2);
      await expect(page2).toHaveURL(/\/library\/ot$/);
    } finally {
      await other.close();
    }
  });

  test('AC-T5-1b: Bắt đầu -> trang của URL đang mở; tải lại, mở trang mới cùng context: không hiện lại', async ({
    page,
    context,
  }) => {
    const problems = collectProblems(page);
    await page.goto('/library/ot');
    await expectWelcome(page);
    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await expect(h1(page)).toHaveText('Ớt');
    await expect(page).toHaveURL(/\/library\/ot$/);
    await expect(mainNav(page)).toBeVisible();

    await page.reload();
    await expect(h1(page)).toHaveText('Ớt');
    await expect(page.getByRole('button', { name: 'Bắt đầu' })).toHaveCount(0);

    await waitForRepositories(page);
    const seenAt = await page.evaluate(
      async () => (await (window as E2eWindow).__PLANT_CARE_E2E__!.settings.get()).welcomeSeenAt,
    );
    expect(seenAt).not.toBeNull();

    const page2 = await context.newPage();
    await page2.goto('/today');
    await expect(h1(page2)).toHaveText('Hôm nay');
    await expect(page2.getByRole('button', { name: 'Bắt đầu' })).toHaveCount(0);
    await page2.close();
    expect(problems).toEqual([]);
  });
});
