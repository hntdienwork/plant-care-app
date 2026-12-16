import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Locator, type Page } from './fixtures';
import { APP_NAME, collectProblems, mainNav } from './helpers';

// T4 - Thư viện cây: danh sách, chi tiết, nguồn tham khảo (AC-4 đến AC-33 phần e2e).

const DATA_DIR = join(import.meta.dirname, '../../src/content/data');

interface SourceJson {
  id: string;
  url: string;
  publisher: string;
  title: string;
  accessedAt: string;
  language: 'vi' | 'en';
}

const SOURCES = JSON.parse(readFileSync(join(DATA_DIR, 'sources.json'), 'utf8')) as SourceJson[];
const SLUGS = ['rau-den', 'hung-que', 'ot'] as const;

function readPlant(slug: string): Record<string, unknown> & { water: { text: string } } {
  return JSON.parse(readFileSync(join(DATA_DIR, 'plants', `${slug}.json`), 'utf8'));
}

/** Mọi id nguồn mà cây dùng (mảng `sources` ở mọi cấp và `attributionSourceId`), tính từ dữ liệu. */
function plantSourceIds(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) plantSourceIds(item, out);
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (key === 'sources' && Array.isArray(child)) {
        for (const id of child) if (typeof id === 'string') out.add(id);
      } else if (key === 'attributionSourceId' && typeof child === 'string') {
        out.add(child);
      } else {
        plantSourceIds(child, out);
      }
    }
  }
  return out;
}

const cards = (page: Page) => page.getByTestId('plant-card');
const cardNames = (page: Page) => cards(page).getByRole('heading', { level: 2 });
const searchBox = (page: Page) => page.getByLabel('Tìm cây theo tên');
const filterOption = (page: Page, legend: 'Độ khó' | 'Nhóm cây', label: string) =>
  page.getByRole('group', { name: legend }).getByRole('radio', { name: label, exact: true });
const stages = (page: Page) => page.locator('[data-block="stage"]');
const sourceItems = (page: Page) => page.locator('[data-source-item]');
const block = (page: Page, name: string) => page.locator(`[data-block="${name}"]`);

async function expandAllStages(page: Page) {
  const buttons = page.getByRole('button', { name: 'Xem các bước' });
  const count = await buttons.count();
  for (let i = 0; i < count; i++) {
    await buttons.nth(i).click();
    await expect(buttons.nth(i)).toHaveAttribute('aria-expanded', 'true');
  }
}

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

async function expectTouchTarget(locator: Locator, label: string) {
  const box = await locator.boundingBox();
  expect(box, label).not.toBeNull();
  expect(box!.width, `${label} rộng`).toBeGreaterThanOrEqual(44);
  expect(box!.height, `${label} cao`).toBeGreaterThanOrEqual(44);
}

test.describe('Danh sách /library (AC-4, AC-5)', () => {
  test('AC-4: tiêu đề, 3 thẻ đúng thứ tự, chỉ dấu bản beta, dòng đếm', async ({ page }) => {
    await page.goto('/library');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thư viện cây');
    await expect(page).toHaveTitle(`Thư viện cây - ${APP_NAME}`);
    await expect(cards(page)).toHaveCount(3);
    await expect(cardNames(page)).toHaveText(['Húng quế', 'Rau dền', 'Ớt']);
    const beta = page.getByText(/bản beta/i);
    await expect(beta).toHaveCount(1);
    await expect(beta).toContainText('3');
    await expect(page.locator('[data-result-count]')).toHaveText('3 cây');
  });

  test('AC-5: nội dung thẻ và bấm thẻ tới trang chi tiết', async ({ page }) => {
    await page.goto('/library');
    const rauDen = cards(page).filter({ hasText: 'Rau dền' });
    await expect(rauDen.locator('svg')).toHaveCount(1);
    for (const text of ['Rau ăn lá', 'Dễ (1/3)', '25–30 ngày', 'Nắng đầy đủ']) {
      await expect(rauDen).toContainText(text);
    }
    const hungQue = cards(page).filter({ hasText: 'Húng quế' });
    await expect(hungQue).toContainText('Thu hoạch sau 30 ngày');
    await expect(hungQue).toContainText('6–8 giờ/ngày');
    const ot = cards(page).filter({ hasText: 'Ớt' });
    for (const text of ['Trung bình (2/3)', '90–100 ngày', 'Rau ăn quả']) {
      await expect(ot).toContainText(text);
    }
    await ot.click();
    await expect(page).toHaveURL(/\/library\/ot$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ớt');
  });
});

test.describe('Tìm kiếm và lọc (AC-8, AC-9, AC-10)', () => {
  test('AC-8: tìm theo tên, không dấu, hoa thường, tên khác', async ({ page }) => {
    await page.goto('/library');
    await searchBox(page).fill('hung que');
    await expect(cardNames(page)).toHaveText(['Húng quế']);
    await searchBox(page).fill('RAU DEN');
    await expect(cardNames(page)).toHaveText(['Rau dền']);
    await searchBox(page).fill('ot cay');
    await expect(cardNames(page)).toHaveText(['Ớt']);
    await expect(page.locator('[data-result-count]')).toHaveText('1 cây');
    await searchBox(page).fill('');
    await expect(cardNames(page)).toHaveText(['Húng quế', 'Rau dền', 'Ớt']);
  });

  test('AC-9: lọc độ khó, nhóm và kết hợp', async ({ page }) => {
    await page.goto('/library');
    for (const label of ['Tất cả', 'Dễ', 'Trung bình', 'Khó']) {
      await expect(filterOption(page, 'Độ khó', label)).toBeVisible();
    }
    for (const label of ['Tất cả', 'Rau ăn lá', 'Gia vị', 'Rau ăn quả']) {
      await expect(filterOption(page, 'Nhóm cây', label)).toBeVisible();
    }
    await expect(filterOption(page, 'Độ khó', 'Tất cả')).toBeChecked();
    await expect(filterOption(page, 'Nhóm cây', 'Tất cả')).toBeChecked();

    await filterOption(page, 'Độ khó', 'Trung bình').check();
    await expect(cardNames(page)).toHaveText(['Ớt']);

    await filterOption(page, 'Độ khó', 'Tất cả').check();
    await filterOption(page, 'Nhóm cây', 'Gia vị').check();
    await expect(cardNames(page)).toHaveText(['Húng quế']);

    await filterOption(page, 'Độ khó', 'Dễ').check();
    await filterOption(page, 'Nhóm cây', 'Rau ăn quả').check();
    await expect(cards(page)).toHaveCount(0);
    await expect(page.locator('[data-result-count]')).toHaveText('0 cây');
  });

  for (const query of ['rau muong', 'xyz']) {
    test(`AC-10: 0 kết quả ("${query}") và nút xoá tìm kiếm và bộ lọc`, async ({ page }) => {
      await page.goto('/library');
      await filterOption(page, 'Nhóm cây', 'Rau ăn lá').check();
      await searchBox(page).fill(query);
      await expect(cards(page)).toHaveCount(0);
      await expect(
        page.getByText('Không tìm thấy cây phù hợp. Thử từ khoá khác hoặc bỏ bớt bộ lọc.'),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Xoá tìm kiếm và bộ lọc' }).click();
      await expect(searchBox(page)).toHaveValue('');
      await expect(filterOption(page, 'Độ khó', 'Tất cả')).toBeChecked();
      await expect(filterOption(page, 'Nhóm cây', 'Tất cả')).toBeChecked();
      await expect(cardNames(page)).toHaveText(['Húng quế', 'Rau dền', 'Ớt']);
    });
  }
});

test.describe('Chi tiết /library/:slug (AC-11 đến AC-16)', () => {
  test('AC-11: rau-den có đủ mục theo thứ tự, vật tư, cách trồng', async ({ page }) => {
    await page.goto('/library/rau-den');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rau dền');
    await expect(page).toHaveTitle(`Rau dền - ${APP_NAME}`);
    await expect(page.locator('main').getByRole('heading', { level: 2 })).toHaveText([
      'Tổng quan',
      'Ánh sáng',
      'Tưới nước',
      'Đất trồng',
      'Bón phân',
      'Thời gian thu hoạch',
      'Cần chuẩn bị',
      'Cách trồng',
      'Các giai đoạn',
      'Nguồn tham khảo',
    ]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const supplies = block(page, 'supplies');
    await expect(supplies.locator('[data-supplies] > li')).toHaveCount(4);
    await expect(supplies).toContainText('Che cho chỗ ươm khi nắng gắt');
    const method = block(page, 'planting-method');
    await expect(method).toContainText('Gieo ươm rồi cấy cây con');
    await expect(method).toContainText('Bắt đầu từ giai đoạn: Gieo ươm cây con');
    await expect(page.getByRole('link', { name: 'Thư viện cây' })).toHaveAttribute(
      'href',
      '/library',
    );
  });

  test('AC-12: tên khác', async ({ page }) => {
    await page.goto('/library/ot');
    await expect(page.getByText('Tên khác: Ớt cay')).toBeVisible();
    await page.goto('/library/rau-den');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rau dền');
    await expect(page.getByText(/Tên khác/)).toHaveCount(0);
  });

  for (const slug of SLUGS) {
    test(`AC-13: ${slug} - mục Tưới nước không có số lần tưới, có ghi chú của app`, async ({
      page,
    }) => {
      await page.goto(`/library/${slug}`);
      const water = block(page, 'water');
      await expect(water).toContainText(readPlant(slug).water.text);
      await expect(water).not.toContainText('Số lần tưới');
      await expect(water).toContainText('Chưa có lịch tưới tự động cho cây này');
    });
  }

  test('AC-14: các giai đoạn khi thu gọn', async ({ page }) => {
    await page.goto('/library/rau-den');
    const list = stages(page);
    await expect(list).toHaveCount(3);
    const expected = [
      ['Gieo ươm cây con', '25–30 ngày'],
      ['Cấy và chăm đến lứa thu đầu', '25–30 ngày'],
      ['Thu hoạch hái tỉa nhiều lứa', '2 tuần'],
    ] as const;
    for (const [i, [name, duration]] of expected.entries()) {
      const stage = list.nth(i);
      await expect(stage).toContainText(`Giai đoạn ${i + 1}`);
      await expect(stage.getByRole('heading', { level: 3 })).toHaveText(name);
      await expect(stage.locator('[data-stage-duration]')).toHaveText(`Thời lượng: ${duration}`);
    }
    await expect(list.nth(2)).toContainText('khoảng cách giữa hai lứa hái liên tiếp');
    await expect(page.locator('[data-block="step"]')).toHaveCount(0);

    await page.goto('/library/hung-que');
    const harvest = stages(page).filter({ hasText: 'Thu hoạch nhiều đợt' });
    await expect(harvest.locator('[data-stage-duration]')).toHaveText('Thời lượng: 10–15 ngày');
    await expect(harvest).toContainText('khoảng cách giữa hai đợt thu liên tiếp');
    await expect(page.locator('[data-block="step"]')).toHaveCount(0);
  });

  test('AC-15: mở rộng và thu gọn giai đoạn', async ({ page }) => {
    await page.goto('/library/rau-den');
    const first = stages(page).nth(0);
    const button = first.getByRole('button', { name: 'Xem các bước' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(first.locator('[data-block="step"]')).toHaveCount(3);
    await expect(first.getByText('Dấu hiệu chuyển giai đoạn')).toBeVisible();
    await expect(first.getByText('Cây con đủ cao để nhổ đi cấy')).toBeVisible();
    await expect(first.getByText('Lỗi thường gặp')).toHaveCount(0);

    // Mở giai đoạn khác không đóng giai đoạn đầu.
    const second = stages(page).nth(1);
    await second.getByRole('button', { name: 'Xem các bước' }).click();
    await expect(second.getByText('Lỗi thường gặp')).toBeVisible();
    await expect(second.locator('[data-block="mistakes"] li')).toHaveCount(3);
    await expect(button).toHaveAttribute('aria-expanded', 'true');

    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(first.locator('[data-block="step"]')).toHaveCount(0);
  });

  test('AC-16: bước thiếu why/successSign không có nhãn rỗng', async ({ page }) => {
    const step = (stage: Locator, title: string) =>
      stage
        .locator('[data-block="step"]')
        .filter({ has: page.getByRole('heading', { name: title, exact: false }) });

    await page.goto('/library/rau-den');
    await stages(page).nth(0).getByRole('button', { name: 'Xem các bước' }).click();
    const gieoHat = step(stages(page).nth(0), 'Gieo hạt');
    await expect(gieoHat).toHaveCount(1);
    await expect(gieoHat).toContainText('Làm gì');
    await expect(gieoHat).not.toContainText('Vì sao');
    await expect(gieoHat).not.toContainText('Dấu hiệu làm đúng');

    await page.goto('/library/hung-que');
    await stages(page).nth(1).getByRole('button', { name: 'Xem các bước' }).click();
    const ngatHoa = step(stages(page).nth(1), 'Ngắt bỏ hoa');
    await expect(ngatHoa).toContainText('Vì sao');
    await expect(ngatHoa).not.toContainText('Dấu hiệu làm đúng');

    await stages(page).nth(2).getByRole('button', { name: 'Xem các bước' }).click();
    const catCanh = step(stages(page).nth(2), 'Cắt cành để thu');
    await expect(catCanh).toContainText('Dấu hiệu làm đúng');
    await expect(catCanh).not.toContainText('Vì sao');
  });
});

test.describe('Mâu thuẫn và nguồn (AC-18, AC-20, AC-21, AC-22)', () => {
  test('AC-18: ot - giai đoạn gieo ươm hiện đủ 2 giá trị kèm nguồn', async ({ page }) => {
    await page.goto('/library/ot');
    const duration = stages(page).nth(0).locator('[data-stage-duration]');
    const values = duration.locator('[data-measure-value]');
    await expect(values).toHaveCount(2);
    await expect(values.nth(0)).toHaveText(
      '30–35 ngày theo Viện Khoa học Nông nghiệp Việt Nam (VAAS)[1], Viện Nghiên cứu Rau quả (FAVRI)[3]',
    );
    await expect(values.nth(1)).toHaveText('32–35 ngày theo Trung tâm Khuyến nông Quốc gia[4]');
    await expect(values.nth(0).getByRole('link')).toHaveText(['[1]', '[3]']);
    await expect(
      values.nth(0).getByRole('link', { name: 'Nguồn 3: Viện Nghiên cứu Rau quả (FAVRI)' }),
    ).toHaveAttribute('href', '#nguon-3');
    await expect(duration).toContainText('Các nguồn ghi khác nhau');
    await expect(page.locator('[data-block="step"]')).toHaveCount(0);
  });

  for (const slug of SLUGS) {
    test(`AC-20/AC-21: ${slug} - mục Nguồn tham khảo khớp dữ liệu`, async ({ page }) => {
      const ids = plantSourceIds(readPlant(slug));
      const expected = SOURCES.filter((source) => ids.has(source.id));
      expect(expected.length).toBe(ids.size);

      await page.goto(`/library/${slug}`);
      const section = page.locator('section', {
        has: page.getByRole('heading', { level: 2, name: 'Nguồn tham khảo' }),
      });
      const links = section.getByRole('link');
      await expect(links).toHaveCount(ids.size);
      const hrefs = await links.evaluateAll((els) => els.map((el) => el.getAttribute('href')));
      expect(new Set(hrefs)).toEqual(new Set(expected.map((source) => source.url)));
      for (let i = 0; i < ids.size; i++) {
        await expect(links.nth(i)).toHaveAttribute('target', '_blank');
        const rel = (await links.nth(i).getAttribute('rel')) ?? '';
        expect(rel.split(/\s+/)).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
      }

      const items = sourceItems(page);
      await expect(items).toHaveCount(ids.size);
      for (let i = 0; i < ids.size; i++) {
        const item = items.nth(i);
        const href = await item.getByRole('link').getAttribute('href');
        const source = SOURCES.find((s) => s.url === href)!;
        await expect(item).toHaveAttribute('id', `nguon-${i + 1}`);
        await expect(item).toContainText(`[${i + 1}]`);
        await expect(item).toContainText(source.publisher);
        await expect(item.getByRole('link')).toHaveText(source.title);
        await expect(item).toContainText('Truy cập ngày 16/12/2026');
        if (source.language === 'en') await expect(item).toContainText('(tiếng Anh)');
        else await expect(item).not.toContainText('tiếng Anh');
      }
    });
  }

  test('AC-21: ot - thứ tự nguồn theo FR-21', async ({ page }) => {
    await page.goto('/library/ot');
    const items = sourceItems(page);
    await expect(items).toHaveCount(4);
    await expect(items.nth(0)).toContainText('Viện Khoa học Nông nghiệp Việt Nam (VAAS)');
    await expect(items.nth(1)).toContainText('Royal Horticultural Society (RHS)');
    await expect(items.nth(2)).toContainText('Viện Nghiên cứu Rau quả (FAVRI)');
    await expect(items.nth(3)).toContainText('Trung tâm Khuyến nông Quốc gia');
  });

  test('AC-22: dấu tham chiếu đúng nguồn, bấm thì nhảy tới mục nguồn', async ({
    page,
    context,
  }) => {
    await page.goto('/library/rau-den');
    const refs = (name: string) => block(page, name).locator('[data-source-ref]');
    await expect(refs('overview')).toHaveText(['[1]']);
    await expect(refs('light')).toHaveText(['[2]']);
    await expect(refs('water')).toHaveText(['[1]', '[2]']);
    await expect(sourceItems(page).nth(0)).toContainText('Trung tâm Khuyến nông thành phố Đà Nẵng');
    await expect(
      block(page, 'overview').getByRole('link', {
        name: 'Nguồn 1: Trung tâm Khuyến nông thành phố Đà Nẵng',
      }),
    ).toHaveAttribute('href', '#nguon-1');

    const pagesBefore = context.pages().length;
    await refs('light').first().click();
    await expect(page).toHaveURL(/\/library\/rau-den#nguon-2$/);
    await expect(page.locator('#nguon-2')).toBeInViewport();
    expect(context.pages().length).toBe(pagesBefore);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rau dền');
  });
});

test.describe('404 cho slug không hợp lệ (AC-25)', () => {
  for (const path of ['/library/rau-muong', '/library/khong-co', '/library/RAU-DEN']) {
    test(`${path} là trang 404 của app, tải lại vẫn vậy`, async ({ page }) => {
      const problems = collectProblems(page);
      for (const action of ['goto', 'reload'] as const) {
        if (action === 'goto') await page.goto(path);
        else await page.reload();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Không tìm thấy trang');
        await expect(page).toHaveTitle(`Không tìm thấy trang - ${APP_NAME}`);
        await expect(page.getByRole('link', { name: 'Về trang Hôm nay' })).toBeVisible();
        await expect(mainNav(page).getByRole('link')).toHaveCount(4);
        expect(new URL(page.url()).pathname).toBe(path);
      }
      await page.waitForLoadState('networkidle');
      expect(problems).toEqual([]);
    });
  }
});

test.describe('"Trồng cây này" (AC-26, AC-27)', () => {
  test('AC-26: từ hung-que tới /my-plants/new?species=hung-que', async ({ page }) => {
    await page.goto('/library/hung-que');
    await page.getByRole('link', { name: 'Trồng cây này' }).click();
    await expect(page).toHaveURL(/\/my-plants\/new\?species=hung-que$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Trồng cây mới');
    await expect(page).toHaveTitle(`Trồng cây mới - ${APP_NAME}`);
    await expect(page.getByText('Cây đã chọn: Húng quế')).toBeVisible();
    await expect(mainNav(page).getByRole('link', { name: 'Cây của tôi' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  for (const path of [
    '/my-plants/new',
    '/my-plants/new?species=',
    '/my-plants/new?species=rau-muong',
  ]) {
    test(`AC-27: ${path} báo chưa chọn cây, không phải 404`, async ({ page }) => {
      const problems = collectProblems(page);
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Trồng cây mới');
      await expect(page.getByText('Chưa chọn cây hoặc cây không có trong thư viện.')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Xem thư viện cây' })).toHaveAttribute(
        'href',
        '/library',
      );
      await expect(page.getByText('Không tìm thấy trang')).toHaveCount(0);
      expect(problems).toEqual([]);
    });
  }

  // T5 (FR-26, FR-40): `/my-plants/:plantId` là trang chi tiết thật; `abc` không có trong repository nên là
  // 404 của app. Ý kiểm của AC-27 (route `new` không nuốt `:plantId` và ngược lại) vẫn giữ.
  test('AC-27: /my-plants/abc vẫn đi vào route chi tiết (id không tồn tại -> 404 của app)', async ({
    page,
  }) => {
    await page.goto('/my-plants/abc');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Không tìm thấy trang');
    await expect(page).toHaveURL(/\/my-plants\/abc$/);
    await expect(mainNav(page).getByRole('link', { name: 'Cây của tôi' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});

test.describe('Bố cục, console, vùng chạm (AC-29, AC-30, AC-31)', () => {
  test('AC-29/AC-30: /library không cuộn ngang, console sạch khi tìm và lọc', async ({ page }) => {
    const problems = collectProblems(page);
    await page.goto('/library');
    await expect(cards(page)).toHaveCount(3);
    await expectNoHorizontalScroll(page);
    await page.reload();
    await expect(cards(page)).toHaveCount(3);
    await searchBox(page).fill('rau');
    await filterOption(page, 'Độ khó', 'Dễ').check();
    await filterOption(page, 'Nhóm cây', 'Rau ăn lá').check();
    await expect(cardNames(page)).toHaveText(['Rau dền']);
    await searchBox(page).fill('xyz');
    await expectNoHorizontalScroll(page);
    await page.getByRole('button', { name: 'Xoá tìm kiếm và bộ lọc' }).click();
    await expect(cards(page)).toHaveCount(3);
    await page.waitForLoadState('networkidle');
    expect(problems).toEqual([]);
  });

  for (const slug of SLUGS) {
    test(`AC-29/AC-30: /library/${slug} mở mọi giai đoạn không cuộn ngang, nguồn cuối không bị che, console sạch`, async ({
      page,
    }) => {
      const problems = collectProblems(page);
      await page.goto(`/library/${slug}`);
      await page.reload();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expandAllStages(page);
      await expectNoHorizontalScroll(page);

      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const last = sourceItems(page).last();
      await expect(last).toBeInViewport();
      const result = await last.evaluate((el) => {
        const nav = document.querySelector('nav[aria-label="Điều hướng chính"]')!;
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.bottom - 2);
        return {
          bottom: r.bottom,
          navTop: nav.getBoundingClientRect().top,
          onTop: hit === el || el.contains(hit),
        };
      });
      expect(result.bottom).toBeLessThanOrEqual(result.navTop);
      expect(result.onTop).toBe(true);

      await page.waitForLoadState('networkidle');
      expect(problems).toEqual([]);
    });
  }

  test('AC-29: /my-plants/new?species=ot không cuộn ngang', async ({ page }) => {
    await page.goto('/my-plants/new?species=ot');
    await expect(page.getByText('Cây đã chọn: Ớt')).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('AC-30: không có request tới origin ngoài khi tải các trang thư viện', async ({
    page,
    baseURL,
  }) => {
    const external: string[] = [];
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.origin !== new URL(baseURL!).origin && url.protocol !== 'data:') {
        external.push(req.url());
      }
    });
    for (const path of [
      '/library',
      '/library/rau-den',
      '/library/hung-que',
      '/library/ot',
      '/my-plants/new?species=ot',
    ]) {
      await page.goto(path);
      if (path.startsWith('/library/')) await expandAllStages(page);
      await page.waitForLoadState('networkidle');
    }
    expect(external).toEqual([]);
  });

  test('AC-31: vùng bấm >= 44x44px', async ({ page }) => {
    await page.goto('/library');
    await expectTouchTarget(cards(page).first(), 'thẻ cây');
    await expectTouchTarget(
      page.getByRole('group', { name: 'Độ khó' }).locator('[data-filter-option]').nth(1),
      'lựa chọn lọc độ khó',
    );
    await expectTouchTarget(filterOption(page, 'Nhóm cây', 'Gia vị'), 'radio lọc nhóm');
    await expectTouchTarget(searchBox(page), 'ô tìm kiếm');

    await page.goto('/library/rau-den');
    await expectTouchTarget(
      page.getByRole('button', { name: 'Xem các bước' }).first(),
      'nút mở rộng giai đoạn',
    );
    await expectTouchTarget(page.getByRole('link', { name: 'Trồng cây này' }), 'Trồng cây này');
    await expectTouchTarget(sourceItems(page).first().getByRole('link'), 'link nguồn');
    await expectTouchTarget(page.getByRole('link', { name: 'Thư viện cây' }), 'link quay về');
  });
});
