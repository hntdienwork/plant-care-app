/* eslint-disable @typescript-eslint/no-explicit-any -- spec QC độc lập, dữ liệu JSON đọc thô */
import { expect, test, type Page } from './fixtures';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// QC độc lập T4 (vòng 1). Đối chiếu trực tiếp 01-phan-tich.md, không dùng helper của develop.
// Dữ liệu kỳ vọng đọc thẳng từ src/content/data (không viết cứng số nguồn / số bước).
const DATA = join(process.cwd(), 'src/content/data');
type Src = {
  id: string;
  url: string;
  publisher: string;
  title: string;
  language: string;
  accessedAt: string;
};
const SOURCES: Src[] = JSON.parse(readFileSync(join(DATA, 'sources.json'), 'utf8'));
const PLANTS: Record<string, any> = Object.fromEntries(
  readdirSync(join(DATA, 'plants'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const p = JSON.parse(readFileSync(join(DATA, 'plants', f), 'utf8'));
      return [p.slug, p];
    }),
);
const SLUGS = Object.keys(PLANTS).sort();

/** Mọi id nguồn xuất hiện trong cây (quét đệ quy mọi `sources` và `attributionSourceId`). */
function allSourceIds(node: any, out = new Set<string>()): Set<string> {
  if (Array.isArray(node)) node.forEach((n) => allSourceIds(n, out));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'sources' && Array.isArray(v)) v.forEach((id) => out.add(id as string));
      else if (k === 'attributionSourceId' && typeof v === 'string') out.add(v);
      else allSourceIds(v, out);
    }
  }
  return out;
}

function watch(page: Page) {
  const problems: string[] = [];
  const external: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`HTTP ${r.status()} ${r.url()}`);
  });
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!['localhost', '127.0.0.1'].includes(u.hostname) && u.protocol.startsWith('http'))
      external.push(r.url());
  });
  return { problems, external };
}

const cards = (page: Page) =>
  page.locator('main a[href^="/library/"]').filter({ has: page.locator('h2') });
const noHScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

async function cardNames(page: Page) {
  return cards(page).locator('h2').allInnerTexts();
}

test.describe('QC T4 - /library', () => {
  test('AC-4/5: tiêu đề, beta, 3 thẻ đúng thứ tự, nội dung thẻ, bấm Ớt', async ({ page }) => {
    const w = watch(page);
    await page.goto('/library');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thư viện cây');
    await expect(page).toHaveTitle('Thư viện cây - Vườn Nhà');
    await expect(page.locator('main')).toContainText(/bản beta[^\n]*3/i);
    await expect(page.locator('main')).toContainText('3 cây');
    expect(await cardNames(page)).toEqual(['Húng quế', 'Rau dền', 'Ớt']);
    const rd = cards(page).filter({ hasText: 'Rau dền' });
    await expect(rd.locator('svg')).toHaveCount(1);
    for (const t of ['Rau ăn lá', 'Dễ (1/3)', '25–30 ngày', 'Nắng đầy đủ'])
      await expect(rd).toContainText(t);
    const hq = cards(page).filter({ hasText: 'Húng quế' });
    for (const t of ['30 ngày', '6–8 giờ/ngày']) await expect(hq).toContainText(t);
    const ot = cards(page).filter({ hasText: 'Ớt' });
    for (const t of ['Trung bình (2/3)', '90–100 ngày', 'Rau ăn quả'])
      await expect(ot).toContainText(t);
    await page.screenshot({
      path: `/tmp/qc-t4-shots/library-${test.info().project.name}.png`,
      fullPage: true,
    });
    expect(await noHScroll(page)).toBe(true);
    await ot.click();
    await expect(page).toHaveURL(/\/library\/ot$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ớt');
    expect(w.problems).toEqual([]);
    expect(w.external).toEqual([]);
  });

  test('AC-8/9/10: tìm, lọc, không kết quả, xoá bộ lọc', async ({ page }) => {
    const w = watch(page);
    await page.goto('/library');
    const box = page.getByLabel('Tìm cây theo tên');
    await box.fill('hung que');
    expect(await cardNames(page)).toEqual(['Húng quế']);
    await box.fill('RAU DEN');
    expect(await cardNames(page)).toEqual(['Rau dền']);
    await box.fill('ot cay');
    expect(await cardNames(page)).toEqual(['Ớt']);
    await box.fill('   ');
    expect(await cardNames(page)).toHaveLength(3);
    await box.fill('');
    expect(await cardNames(page)).toHaveLength(3);

    const diff = page.getByRole('group', { name: 'Độ khó' });
    const grp = page.getByRole('group', { name: 'Nhóm cây' });
    for (const l of ['Tất cả', 'Dễ', 'Trung bình', 'Khó'])
      await expect(diff.getByRole('radio', { name: l, exact: true })).toBeVisible();
    for (const l of ['Tất cả', 'Rau ăn lá', 'Gia vị', 'Rau ăn quả'])
      await expect(grp.getByRole('radio', { name: l, exact: true })).toBeVisible();
    await expect(diff.getByRole('radio', { name: 'Tất cả' })).toBeChecked();
    await expect(grp.getByRole('radio', { name: 'Tất cả' })).toBeChecked();

    await diff.getByText('Trung bình', { exact: true }).click();
    expect(await cardNames(page)).toEqual(['Ớt']);
    await diff.getByText('Tất cả', { exact: true }).click();
    await grp.getByText('Gia vị', { exact: true }).click();
    expect(await cardNames(page)).toEqual(['Húng quế']);
    await diff.getByText('Dễ', { exact: true }).click();
    await grp.getByText('Rau ăn quả', { exact: true }).click();
    await expect(cards(page)).toHaveCount(0);
    await expect(page.locator('main')).toContainText('0 cây');
    await expect(page.locator('main')).toContainText('Không tìm thấy cây phù hợp');
    await page.getByRole('button', { name: 'Xoá tìm kiếm và bộ lọc' }).click();
    expect(await cardNames(page)).toHaveLength(3);

    for (const q of ['rau muong', 'xyz']) {
      await box.fill(q);
      await expect(cards(page)).toHaveCount(0);
      await expect(page.locator('main')).toContainText('Không tìm thấy cây phù hợp');
      await page.getByRole('button', { name: 'Xoá tìm kiếm và bộ lọc' }).click();
      await expect(box).toHaveValue('');
      await expect(diff.getByRole('radio', { name: 'Tất cả' })).toBeChecked();
      await expect(grp.getByRole('radio', { name: 'Tất cả' })).toBeChecked();
      expect(await cardNames(page)).toEqual(['Húng quế', 'Rau dền', 'Ớt']);
    }
    // AND: tìm "rau" + nhóm Gia vị = 0
    await box.fill('rau');
    await grp.getByText('Gia vị', { exact: true }).click();
    await expect(cards(page)).toHaveCount(0);
    expect(w.problems).toEqual([]);
  });
});

test.describe('QC T4 - chi tiết', () => {
  test('AC-11/12: rau-den h2 thứ tự, vật tư, cách trồng; tên khác', async ({ page }) => {
    await page.goto('/library/rau-den');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rau dền');
    await expect(page).toHaveTitle('Rau dền - Vườn Nhà');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    expect(await page.locator('main h2').allInnerTexts()).toEqual([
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
    const sup = page.locator('section', {
      has: page.getByRole('heading', { name: 'Cần chuẩn bị' }),
    });
    await expect(sup.locator('li')).toHaveCount(PLANTS['rau-den'].supplies.items.length);
    expect(PLANTS['rau-den'].supplies.items.length).toBe(4);
    await expect(sup).toContainText('Che cho chỗ ươm khi nắng gắt');
    const ct = page.locator('section', {
      has: page.getByRole('heading', { name: 'Cách trồng', level: 2 }),
    });
    await expect(ct).toContainText('Gieo ươm rồi cấy cây con');
    await expect(ct).toContainText('Bắt đầu từ giai đoạn: Gieo ươm cây con');
    await expect(page.locator('main')).not.toContainText('Tên khác');
    await expect(page.getByRole('link', { name: /Thư viện cây/ }).first()).toHaveAttribute(
      'href',
      '/library',
    );
    await page.goto('/library/ot');
    await expect(page.locator('main')).toContainText('Tên khác: Ớt cay');
  });

  for (const slug of SLUGS) {
    test(`AC-13/FR-29: ${slug} - Tưới nước không có số tưới bịa`, async ({ page }) => {
      const plant = PLANTS[slug];
      expect(plant.water.frequency).toBeUndefined();
      await page.goto(`/library/${slug}`);
      const sec = page.locator('section', {
        has: page.getByRole('heading', { name: 'Tưới nước', level: 2 }),
      });
      await expect(sec).toContainText(plant.water.text);
      await expect(sec).not.toContainText('Số lần tưới');
      await expect(sec).toContainText('Chưa có lịch tưới tự động cho cây này');
      // Bỏ water.text và dấu [n]: phần còn lại không được có chữ số nào.
      const full = (await sec.innerText()).replace(plant.water.text, '').replace(/\[\d+\]/g, '');
      expect(full).not.toMatch(/\d/);
      // Không có chuỗi kiểu "lần/ngày", "cách N ngày" tự sinh ở bất cứ đâu trên trang
      const main = await page.locator('main').innerText();
      expect(main).not.toMatch(/lần\/ngày|lần\/tuần|ngày một lần|Ngày thứ/);
      await page.screenshot({
        path: `/tmp/qc-t4-shots/${slug}-${test.info().project.name}.png`,
        fullPage: true,
      });
    });
  }

  test('AC-14/15/16: giai đoạn thu gọn, mở rộng, bước thiếu why/successSign', async ({ page }) => {
    await page.goto('/library/rau-den');
    const stages = page.locator('[data-stage-list] > li');
    await expect(stages).toHaveCount(3);
    const exp = [
      ['Gieo ươm cây con', '25–30 ngày'],
      ['Cấy và chăm đến lứa thu đầu', '25–30 ngày'],
      ['Thu hoạch hái tỉa nhiều lứa', '2 tuần'],
    ];
    for (let i = 0; i < 3; i++) {
      const s = stages.nth(i);
      await expect(s).toContainText(`Giai đoạn ${i + 1}`);
      await expect(s.locator('h3')).toHaveText(exp[i]![0]!);
      await expect(s).toContainText(`Thời lượng: ${exp[i]![1]}`);
      await expect(s.getByRole('button', { name: 'Xem các bước' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    }
    await expect(stages.nth(2)).toContainText('khoảng cách giữa hai lứa hái liên tiếp');
    await expect(page.getByText('Làm gì')).toHaveCount(0);

    const b1 = stages.nth(0).getByRole('button', { name: 'Xem các bước' });
    await b1.click();
    await expect(b1).toHaveAttribute('aria-expanded', 'true');
    await expect(stages.nth(0).locator('[data-stage-steps] > li')).toHaveCount(
      PLANTS['rau-den'].stages[0].steps.length,
    );
    expect(PLANTS['rau-den'].stages[0].steps.length).toBe(3);
    await expect(stages.nth(0)).toContainText('Dấu hiệu chuyển giai đoạn');
    if (PLANTS['rau-den'].stages[0].commonMistakes)
      await expect(stages.nth(0)).toContainText('Lỗi thường gặp');
    // mở giai đoạn 2, giai đoạn 1 vẫn mở
    await stages.nth(1).getByRole('button', { name: 'Xem các bước' }).click();
    await expect(b1).toHaveAttribute('aria-expanded', 'true');
    const gieo = stages.nth(0).locator('[data-stage-steps] > li', { hasText: 'Gieo hạt' }).first();
    await expect(gieo).toContainText('Làm gì');
    await expect(gieo).not.toContainText('Vì sao');
    await expect(gieo).not.toContainText('Dấu hiệu làm đúng');
    await b1.click();
    await expect(b1).toHaveAttribute('aria-expanded', 'false');
    await expect(stages.nth(0).locator('[data-stage-steps] > li')).toHaveCount(0);

    await page.goto('/library/hung-que');
    const hs = page.locator('[data-stage-list] > li');
    const nhieu = hs.filter({ has: page.locator('h3', { hasText: 'Thu hoạch nhiều đợt' }) });
    await expect(nhieu).toContainText('Thời lượng: 10–15 ngày');
    await expect(nhieu).toContainText('khoảng cách giữa hai đợt thu liên tiếp');
    await hs.nth(1).getByRole('button', { name: 'Xem các bước' }).click();
    const ngat = hs.nth(1).locator('[data-stage-steps] > li', { hasText: 'Ngắt bỏ hoa' });
    await expect(ngat).toContainText('Vì sao');
    await expect(ngat).not.toContainText('Dấu hiệu làm đúng');
    await hs.nth(2).getByRole('button', { name: 'Xem các bước' }).click();
    const cat = hs.nth(2).locator('[data-stage-steps] > li', { hasText: 'Cắt cành để thu' });
    await expect(cat).toContainText('Dấu hiệu làm đúng');
    await expect(cat).not.toContainText('Vì sao');
  });

  test('AC-18: ot gieo ươm hiện đủ 2 giá trị mâu thuẫn kèm nguồn', async ({ page }) => {
    await page.goto('/library/ot');
    const st = page.locator('[data-stage-list] > li').first();
    const dur = st.locator('[data-stage-duration]');
    const txt = (await dur.innerText()).replace(/\s+/g, ' ');
    expect(txt).toContain('30–35 ngày theo Viện Khoa học Nông nghiệp Việt Nam (VAAS)');
    expect(txt).toMatch(
      /30–35 ngày theo Viện Khoa học Nông nghiệp Việt Nam \(VAAS\)\s*\[1\],? ?Viện Nghiên cứu Rau quả \(FAVRI\)\s*\[3\]/,
    );
    expect(txt).toMatch(/32–35 ngày theo Trung tâm Khuyến nông Quốc gia\s*\[4\]/);
    expect(txt).toContain('Các nguồn ghi khác nhau');
    expect(txt.indexOf('30–35')).toBeLessThan(txt.indexOf('32–35'));
    await expect(dur.getByRole('link', { name: /^Nguồn 1: Viện Khoa học/ })).toHaveAttribute(
      'href',
      /#/,
    );
  });

  for (const slug of SLUGS) {
    test(`AC-20/21: ${slug} nguồn tham khảo khớp dữ liệu`, async ({ page, context }) => {
      await page.goto(`/library/${slug}`);
      const ids = [...allSourceIds(PLANTS[slug])];
      const srcs = ids.map((id) => SOURCES.find((s) => s.id === id)!);
      const sec = page.locator('section', {
        has: page.getByRole('heading', { name: 'Nguồn tham khảo', level: 2 }),
      });
      const links = sec.locator('a');
      await expect(links).toHaveCount(ids.length);
      const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      expect(new Set(hrefs)).toEqual(new Set(srcs.map((s) => s.url)));
      for (let i = 0; i < ids.length; i++) {
        const a = links.nth(i);
        await expect(a).toHaveAttribute('target', '_blank');
        const rel = (await a.getAttribute('rel')) ?? '';
        expect(rel).toContain('noopener');
        expect(rel).toContain('noreferrer');
      }
      const items = sec.locator('ol > li');
      for (let i = 0; i < ids.length; i++) {
        const it = items.nth(i);
        const href = await it.locator('a').getAttribute('href');
        const s = srcs.find((x) => x.url === href)!;
        await expect(it).toContainText(`[${i + 1}]`);
        await expect(it).toContainText(s.publisher);
        await expect(it).toContainText(s.title);
        const [y, m, d] = s.accessedAt.split('-');
        await expect(it).toContainText(`Truy cập ngày ${d}/${m}/${y}`);
        if (s.language === 'en') await expect(it).toContainText('(tiếng Anh)');
        else await expect(it).not.toContainText('(tiếng Anh)');
      }
      if (slug === 'ot') {
        const pubs = [
          'Viện Khoa học Nông nghiệp Việt Nam (VAAS)',
          'RHS',
          'Viện Nghiên cứu Rau quả (FAVRI)',
          'Trung tâm Khuyến nông Quốc gia',
        ];
        for (let i = 0; i < 4; i++) await expect(items.nth(i)).toContainText(pubs[i]!);
      }
      // Bấm link nguồn thật: mở tab mới (chặn mạng ngoài)
      await context.route(/^https?:\/\/(?!localhost)/, (r) =>
        r.fulfill({ status: 200, body: 'blocked' }),
      );
      const [popup] = await Promise.all([context.waitForEvent('page'), links.first().click()]);
      expect(popup).not.toBe(page);
      await popup.close();
      expect(page.url()).toContain(`/library/${slug}`);
    });
  }

  test('AC-22: dấu tham chiếu rau-den đúng nguồn, bấm [2] nhảy nội trang', async ({
    page,
    context,
  }) => {
    await page.goto('/library/rau-den');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rau dền');
    const block = (n: string) =>
      page.locator('section', { has: page.getByRole('heading', { name: n, level: 2 }) });
    const refs = async (n: string) => block(n).locator('a[href^="#"]').allInnerTexts();
    expect(await refs('Tổng quan')).toEqual(['[1]']);
    expect(await refs('Ánh sáng')).toEqual(['[2]']);
    expect(await refs('Tưới nước')).toEqual(['[1]', '[2]']);
    await expect(
      page.getByRole('link', { name: 'Nguồn 1: Trung tâm Khuyến nông thành phố Đà Nẵng' }).first(),
    ).toBeVisible();
    const items = block('Nguồn tham khảo').locator('ol > li');
    await expect(items.nth(0)).toContainText('Trung tâm Khuyến nông thành phố Đà Nẵng');
    const before = context.pages().length;
    await block('Ánh sáng').locator('a[href^="#"]', { hasText: '[2]' }).click();
    await expect(page).toHaveURL(/#.+/);
    await expect(items.nth(1)).toBeInViewport();
    expect(context.pages().length).toBe(before);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rau dền');
  });
});

test.describe('QC T4 - 404 và Trồng cây này', () => {
  for (const p of ['/library/rau-muong', '/library/khong-co', '/library/RAU-DEN']) {
    test(`AC-25: ${p}`, async ({ page }) => {
      for (const reload of [false, true]) {
        if (reload) await page.reload();
        else await page.goto(p);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Không tìm thấy trang');
        await expect(page).toHaveTitle('Không tìm thấy trang - Vườn Nhà');
        await expect(page.getByRole('link', { name: 'Về trang Hôm nay' })).toBeVisible();
        await expect(
          page.getByRole('navigation', { name: 'Điều hướng chính' }).getByRole('link'),
        ).toHaveCount(4);
        expect(new URL(page.url()).pathname).toBe(p);
      }
    });
  }

  test('AC-26/27: Trồng cây này và trang giữ chỗ', async ({ page }) => {
    const w = watch(page);
    await page.goto('/library/hung-que');
    const btn = page.getByRole('link', { name: 'Trồng cây này' });
    const box = await btn.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
    const before = await page.evaluate(async () => {
      const list = await indexedDB.databases();
      const out: Record<string, number> = {};
      for (const d of list) {
        const db: IDBDatabase = await new Promise((res, rej) => {
          const r = indexedDB.open(d.name!);
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
        let total = 0;
        for (const s of Array.from(db.objectStoreNames)) {
          total += await new Promise<number>((res) => {
            const r = db.transaction(s).objectStore(s).count();
            r.onsuccess = () => res(r.result);
          });
        }
        db.close();
        out[d.name!] = total;
      }
      return out;
    });
    await btn.click();
    await expect(page).toHaveURL(/\/my-plants\/new\?species=hung-que$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Trồng cây mới');
    await expect(page).toHaveTitle('Trồng cây mới - Vườn Nhà');
    await expect(page.locator('main')).toContainText('Cây đã chọn: Húng quế');
    // T5 (FR-40, AC-T4-8): trang giữ chỗ đã thay bằng form tạo cây thật.
    await expect(page.locator('main')).not.toContainText('Form tạo cây đang được xây dựng.');
    await expect(page.getByLabel('Tên cây')).toHaveValue('Húng quế của tôi');
    await expect(
      page
        .getByRole('navigation', { name: 'Điều hướng chính' })
        .getByRole('link', { name: 'Cây của tôi' }),
    ).toHaveAttribute('aria-current', 'page');
    // AC-28: không ghi IndexedDB khi vào trang và tải lại trang
    const after = await page.evaluate(async () => {
      const list = await indexedDB.databases();
      const out: Record<string, number> = {};
      for (const d of list) {
        const db: IDBDatabase = await new Promise((res, rej) => {
          const r = indexedDB.open(d.name!);
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
        let total = 0;
        for (const s of Array.from(db.objectStoreNames)) {
          total += await new Promise<number>((res) => {
            const r = db.transaction(s).objectStore(s).count();
            r.onsuccess = () => res(r.result);
          });
        }
        db.close();
        out[d.name!] = total;
      }
      return out;
    });
    await page.reload();
    await expect(page.locator('main')).toContainText('Cây đã chọn: Húng quế');
    const after2 = await page.evaluate(async () => {
      const list = await indexedDB.databases();
      const out: Record<string, number> = {};
      for (const d of list) {
        const db: IDBDatabase = await new Promise((res, rej) => {
          const r = indexedDB.open(d.name!);
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
        let total = 0;
        for (const s of Array.from(db.objectStoreNames)) {
          total += await new Promise<number>((res) => {
            const r = db.transaction(s).objectStore(s).count();
            r.onsuccess = () => res(r.result);
          });
        }
        db.close();
        out[d.name!] = total;
      }
      return out;
    });
    console.log('QC IDB', JSON.stringify(before), JSON.stringify(after), JSON.stringify(after2));
    expect(after).toEqual(before);
    expect(after2).toEqual(before);
    for (const p of [
      '/my-plants/new',
      '/my-plants/new?species=',
      '/my-plants/new?species=rau-muong',
    ]) {
      await page.goto(p);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Trồng cây mới');
      await expect(page.locator('main')).toContainText(
        'Chưa chọn cây hoặc cây không có trong thư viện.',
      );
      await expect(
        page.locator('main').getByRole('link', { name: 'Xem thư viện cây' }),
      ).toHaveAttribute('href', '/library');
    }
    // T5 (FR-26, FR-40): id không có trong repository là 404 của app.
    await page.goto('/my-plants/abc');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Không tìm thấy trang');
    expect(w.problems).toEqual([]);
  });
});

test.describe('QC T4 - bố cục, console, vùng chạm', () => {
  for (const slug of SLUGS) {
    test(`AC-29/30/31: ${slug} mở mọi giai đoạn`, async ({ page }) => {
      const w = watch(page);
      await page.goto(`/library/${slug}`);
      await page.reload();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(PLANTS[slug].name);
      const btns = page.getByRole('button', { name: 'Xem các bước' });
      const n = await btns.count();
      expect(n).toBe(PLANTS[slug].stages.length);
      for (let i = 0; i < n; i++) await btns.nth(i).click();
      for (let i = 0; i < n; i++)
        await expect(btns.nth(i)).toHaveAttribute('aria-expanded', 'true');
      expect(await noHScroll(page)).toBe(true);
      const bb = await btns.first().boundingBox();
      expect(bb!.height).toBeGreaterThanOrEqual(44);
      expect(bb!.width).toBeGreaterThanOrEqual(44);
      const srcLink = page
        .locator('section', { has: page.getByRole('heading', { name: 'Nguồn tham khảo' }) })
        .locator('a')
        .first();
      const sb = await srcLink.boundingBox();
      expect(sb!.height).toBeGreaterThanOrEqual(44);
      expect(sb!.width).toBeGreaterThanOrEqual(44);
      // Mục nguồn cuối không bị bottom nav che khi cuộn hết
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const last = page
        .locator('section', { has: page.getByRole('heading', { name: 'Nguồn tham khảo' }) })
        .locator('ol > li')
        .last();
      const lb = await last.boundingBox();
      const nav = await page.getByRole('navigation', { name: 'Điều hướng chính' }).boundingBox();
      expect(lb!.y + lb!.height).toBeLessThanOrEqual(nav!.y + 0.5);
      await page.screenshot({
        path: `/tmp/qc-t4-shots/${slug}-expanded-${test.info().project.name}.png`,
        fullPage: true,
      });
      expect(w.problems).toEqual([]);
      expect(w.external).toEqual([]);
    });
  }

  test('AC-29/31: /library và /my-plants/new?species=ot không cuộn ngang, vùng chạm', async ({
    page,
  }) => {
    const w = watch(page);
    await page.goto('/library');
    expect(await noHScroll(page)).toBe(true);
    const cb = await cards(page).first().boundingBox();
    expect(cb!.height).toBeGreaterThanOrEqual(44);
    const opt = await page
      .getByRole('group', { name: 'Độ khó' })
      .locator('label')
      .filter({ hasText: 'Dễ' })
      .boundingBox();
    expect(opt!.height).toBeGreaterThanOrEqual(44);
    expect(opt!.width).toBeGreaterThanOrEqual(44);
    await page.goto('/my-plants/new?species=ot');
    await expect(page.locator('main')).toContainText('Cây đã chọn: Ớt');
    expect(await noHScroll(page)).toBe(true);
    expect(w.problems).toEqual([]);
    expect(w.external).toEqual([]);
  });
});
