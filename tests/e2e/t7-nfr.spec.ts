import { expect, test } from './fixtures';
import {
  browserToday,
  createPlantViaHook,
  waitForRepositories,
  type E2eWindow,
} from './data-helpers';
import { collectProblems, mainNav } from './helpers';
import {
  addDays,
  dialog,
  expectNoHorizontalScroll,
  expectTouchTarget,
  h1,
  makePng,
} from './t5-helpers';
import {
  brokenJpg,
  camera,
  entriesOf,
  entryItems,
  library,
  noteField,
  openNewEntry,
  png,
  previews,
  saveButton,
  saveEntry,
  seedEntries,
  thumbs,
} from './t7-helpers';

// Phi chức năng của nhật ký (AC-T7-8, 9, 10).

test('AC-T7-8: 40 mục, 200 ảnh: 20 mục đầu hiện trong 1 giây, chỉ dùng thumbnail', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/today');
  await waitForRepositories(page);
  const id = await createPlantViaHook(page, { name: 'Cây nhiều ảnh' });
  const today = await browserToday(page);
  const photoIds = await page.evaluate(async () => {
    const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
    const draw = async (width: number, height: number) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      for (let i = 0; i < 400; i++) {
        ctx.fillStyle = `hsl(${(i * 47) % 360} 70% 50%)`;
        ctx.fillRect((i * 97) % width, (i * 61) % height, width / 6, height / 6);
      }
      return new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/jpeg', 0.85));
    };
    const blob = await draw(1600, 1200);
    const thumbnail = await draw(400, 300);
    const ids: string[] = [];
    for (let i = 0; i < 200; i++) {
      const photo = await repos.photos.create({
        blob,
        thumbnail,
        mimeType: 'image/jpeg',
        width: 1600,
        height: 1200,
      });
      ids.push(photo.id);
    }
    return ids;
  });
  await seedEntries(
    page,
    id,
    Array.from({ length: 40 }, (_, i) => ({
      date: addDays(today, -i),
      note: `Mục ${i + 1}`,
      photoIds: photoIds.slice(i * 5, i * 5 + 5),
    })),
  );
  await page.goto('/my-plants');
  const card = page.getByRole('link', { name: 'Cây nhiều ảnh' });
  await expect(card).toBeVisible();
  // Đo ngay trong trang, từ lúc bấm tới khi đủ 20 mục, để không tính thời gian của công cụ test.
  const elapsed = await card.evaluate(
    (link: HTMLElement) =>
      new Promise<number>((resolve) => {
        const start = performance.now();
        const check = () => {
          if (document.querySelectorAll('[data-journal-entry]').length >= 20) {
            resolve(performance.now() - start);
          } else requestAnimationFrame(check);
        };
        link.click();
        check();
      }),
  );
  expect(elapsed).toBeLessThan(1000);
  await expect(entryItems(page)).toHaveCount(20);
  await expect(thumbs(page)).toHaveCount(100);
  await expect
    .poll(() =>
      thumbs(page)
        .locator('img')
        .evaluateAll((imgs) => [
          ...new Set(imgs.map((img) => (img as HTMLImageElement).naturalWidth)),
        ]),
    )
    .toEqual([400]);
});

test('AC-T7-9: không cuộn ngang, vùng chạm >= 44px, nav không che cuối trang', async ({ page }) => {
  await page.goto('/today');
  await waitForRepositories(page);
  const id = await createPlantViaHook(page);
  await openNewEntry(page, id);
  await expectNoHorizontalScroll(page);
  await noteField(page).fill('a'.repeat(2000));
  const image = await makePng(page, 900, 700);
  await library(page).setInputFiles([1, 2, 3, 4].map((n) => png(`${n}.png`, image)));
  await expect(previews(page)).toHaveCount(4);
  const longName = `${'ten-file-rat-dai'.repeat(12)}.jpg`;
  await library(page).setInputFiles([
    brokenJpg(longName),
    png('5.png', image),
    png(`${'x'.repeat(200)}.png`, image),
  ]);
  await expect(previews(page)).toHaveCount(5);
  await expect(page.locator('[data-photo-error]')).toContainText(longName);
  await expectNoHorizontalScroll(page);

  const expectAboveNav = async (label: string) => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const content = await page.locator('main > *').last().boundingBox();
    const nav = await mainNav(page).boundingBox();
    expect(content!.y + content!.height, label).toBeLessThanOrEqual(nav!.y + 0.5);
  };
  await expectAboveNav('form');
  for (const target of [
    camera(page),
    library(page),
    page.getByRole('button', { name: 'Bỏ ảnh 1' }),
    saveButton(page),
    page.getByRole('link', { name: 'Huỷ' }),
  ]) {
    await expectTouchTarget(target, String(target));
  }

  await saveEntry(page, id);
  await expect(entryItems(page)).toHaveCount(1);
  await expectNoHorizontalScroll(page);
  await expectAboveNav('chi tiết');
  await expectTouchTarget(page.getByRole('link', { name: /^Sửa nhật ký/ }), 'Sửa');
  await expectTouchTarget(thumbs(page).first(), 'thumbnail');
  await thumbs(page).first().click();
  await expect(dialog(page).getByRole('img')).toBeVisible();
  await expectNoHorizontalScroll(page);
  for (const name of ['Ảnh trước', 'Ảnh sau', 'Đóng']) {
    await expectTouchTarget(dialog(page).getByRole('button', { name }), name);
  }
  // Ảnh và các nút vừa khung nhìn, không phải cuộn trong hộp thoại.
  const panel = await dialog(page).evaluate((el) => [el.scrollHeight, el.clientHeight]);
  expect(panel[0]).toBeLessThanOrEqual(panel[1]!);
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: /^Sửa nhật ký/ }).click();
  await expect(h1(page)).toHaveText('Sửa nhật ký');
  await expect(h1(page)).toBeInViewport();
  await expect(previews(page)).toHaveCount(5);
  await expectNoHorizontalScroll(page);
  await expectTouchTarget(page.getByRole('button', { name: 'Xoá mục này' }), 'Xoá mục này');
});

test('AC-T7-10: ghi, phóng to, sửa, xoá: console sạch, không request ra ngoài, giải phóng object URL', async ({
  page,
  baseURL,
}) => {
  await page.addInitScript(() => {
    const live = new Set<string>();
    (window as unknown as { __liveUrls: Set<string> }).__liveUrls = live;
    const { createObjectURL, revokeObjectURL } = URL;
    URL.createObjectURL = (object: Blob) => {
      const url = createObjectURL.call(URL, object);
      live.add(url);
      return url;
    };
    URL.revokeObjectURL = (url: string) => {
      live.delete(url);
      revokeObjectURL.call(URL, url);
    };
  });
  const problems = collectProblems(page);
  const external: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(baseURL!) && !/^(data|blob):/.test(url)) external.push(url);
  });
  await page.goto('/today');
  await waitForRepositories(page);
  const id = await createPlantViaHook(page);
  await openNewEntry(page, id);
  await noteField(page).fill('Một mục');
  await library(page).setInputFiles([
    png('a.png', await makePng(page, 900, 600)),
    png('b.png', await makePng(page, 600, 900)),
  ]);
  await expect(previews(page)).toHaveCount(2);
  await saveEntry(page, id);
  await thumbs(page).first().click();
  await dialog(page).getByRole('button', { name: 'Ảnh sau' }).click();
  await dialog(page).getByRole('button', { name: 'Đóng' }).click();
  await page.getByRole('link', { name: /^Sửa nhật ký/ }).click();
  await page.getByRole('button', { name: 'Bỏ ảnh 1' }).click();
  await saveEntry(page, id);
  await page.getByRole('link', { name: /^Sửa nhật ký/ }).click();
  await page.getByRole('button', { name: 'Xoá mục này' }).click();
  await dialog(page).getByRole('button', { name: 'Xoá mục' }).click();
  await expect(page.getByText('Chưa có mục nhật ký nào.')).toBeVisible();
  expect(await entriesOf(page, id)).toEqual([]);
  expect(problems).toEqual([]);
  expect(external).toEqual([]);
  const live = await page.evaluate(
    () => (window as unknown as { __liveUrls: Set<string> }).__liveUrls.size,
  );
  expect(live).toBe(0);
});
